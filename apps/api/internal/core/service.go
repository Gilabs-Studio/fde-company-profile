package core

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"sync"
	"time"

	"gilabs.id/portal/api/internal/platform/cache"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrInvalidCredentials       = errors.New("AUTH_INVALID_CREDENTIALS")
	ErrOrgSuspended            = errors.New("AUTH_ORG_SUSPENDED")
	ErrRateLimited             = errors.New("RATE_LIMITED")
	ErrPasswordTooShort        = errors.New("PASSWORD_TOO_SHORT")
	ErrLastOwnerCannotBeDemoted = errors.New("LAST_OWNER_CANNOT_BE_DEMOTED")
	ErrLastOwnerCannotBeRemoved = errors.New("LAST_OWNER_CANNOT_BE_REMOVED")
	ErrInvalidResetToken       = errors.New("INVALID_RESET_TOKEN")
	ErrInviteNotFound                       = errors.New("INVITE_NOT_FOUND")
	ErrUserAlreadyExists                    = errors.New("USER_ALREADY_EXISTS")
	ErrInvalidWhatsApp                      = errors.New("INVALID_WHATSAPP")
	ErrSecurityNotificationCannotBeDisabled = errors.New("SECURITY_NOTIFICATION_CANNOT_BE_DISABLED")
	ErrInvalidNotificationKey               = errors.New("INVALID_NOTIFICATION_KEY")
	ErrUserSuspended                        = errors.New("AUTH_USER_SUSPENDED")
	ErrStaffNotFound                        = errors.New("STAFF_NOT_FOUND")
	ErrInvalidStaffRole                     = errors.New("INVALID_STAFF_ROLE")
	ErrCannotModifySelf                     = errors.New("STAFF_CANNOT_MODIFY_SELF")
	ErrLastAdminProtected                   = errors.New("STAFF_LAST_ADMIN_PROTECTED")
)

type authCacheEntry struct {
	Session    Session
	User       User
	PrimaryOrg *Organization
	ClientRole string
}

func cloneAuthCacheEntry(src authCacheEntry) authCacheEntry {
	out := authCacheEntry{
		Session:    src.Session,
		User:       src.User,
		ClientRole: src.ClientRole,
	}
	out.Session.User = nil
	if src.PrimaryOrg != nil {
		orgCopy := *src.PrimaryOrg
		out.PrimaryOrg = &orgCopy
	}
	return out
}

var (
	defaultServiceMu sync.RWMutex
	defaultService   *Service
)

// SetDefaultService registers the process-wide core Service shared across core and module route groups.
func SetDefaultService(svc *Service) {
	defaultServiceMu.Lock()
	defer defaultServiceMu.Unlock()
	defaultService = svc
}

// GetDefaultService returns the registered core Service or lazily constructs one backed by gormDB.
func GetDefaultService(gormDB *gorm.DB) *Service {
	defaultServiceMu.RLock()
	svc := defaultService
	defaultServiceMu.RUnlock()
	if svc != nil {
		return svc
	}
	if gormDB == nil {
		return nil
	}
	defaultServiceMu.Lock()
	defer defaultServiceMu.Unlock()
	if defaultService != nil {
		return defaultService
	}
	l := slog.Default()
	repo := NewRepository(gormDB)
	audit := NewAuditRecorder(gormDB, l)
	numbering := NewNumberingService(gormDB)
	orgs := NewOrgsService(gormDB)
	notifier := GetDefaultNotifier(gormDB)
	svc = NewService(repo, audit, numbering, orgs, notifier, nil)
	defaultService = svc
	return svc
}

// Service provides high-level business logic for authentication, tenant, and team administration.
type Service struct {
	repo        *Repository
	audit       *AuditRecorder
	numbering   *NumberingService
	orgs        *OrgsService
	notifier    *Notifier
	rateLimiter *RateLimiter

	authCacheMu   sync.RWMutex
	authCache     *cache.TTLCache[authCacheEntry]
	lastSeenMu    sync.Mutex
	lastSeenTouch map[string]time.Time
}

// NewService constructs a new core Service.
func NewService(
	repo *Repository,
	audit *AuditRecorder,
	numbering *NumberingService,
	orgs *OrgsService,
	notifier *Notifier,
	rateLimiter *RateLimiter,
) *Service {
	if notifier != nil && repo != nil {
		notifier.SetPreferencesChecker(repo)
	}
	if notifier != nil && audit != nil {
		notifier.SetAuditLogger(audit)
	}
	return &Service{
		repo:        repo,
		audit:       audit,
		numbering:   numbering,
		orgs:        orgs,
		notifier:    notifier,
		rateLimiter: rateLimiter,
		authCache: cache.NewTTLCache(cache.Options[authCacheEntry]{
			TTL:         5 * time.Second,
			MaxEntries:  4096,
			LoadTimeout: 10 * time.Second,
			Clone:       cloneAuthCacheEntry,
		}),
		lastSeenTouch: make(map[string]time.Time),
	}
}

// ConfigureAuthCache replaces the session auth cache with custom TTL and capacity bounds.
func (s *Service) ConfigureAuthCache(ttl time.Duration, maxEntries int) {
	if s == nil {
		return
	}
	s.authCacheMu.Lock()
	defer s.authCacheMu.Unlock()
	if ttl <= 0 {
		s.authCache = nil
		return
	}
	s.authCache = cache.NewTTLCache(cache.Options[authCacheEntry]{
		TTL:         ttl,
		MaxEntries:  maxEntries,
		LoadTimeout: 10 * time.Second,
		Clone:       cloneAuthCacheEntry,
	})
}

func (s *Service) currentAuthCache() *cache.TTLCache[authCacheEntry] {
	if s == nil {
		return nil
	}
	s.authCacheMu.RLock()
	c := s.authCache
	s.authCacheMu.RUnlock()
	return c
}

// InvalidateUserSessions evicts all cached auth entries belonging to userID.
func (s *Service) InvalidateUserSessions(userID string) {
	if c := s.currentAuthCache(); c != nil && userID != "" {
		c.DeleteIf(func(e authCacheEntry) bool {
			return e.User.ID == userID || e.Session.UserID == userID
		})
	}
}

// InvalidateOrgSessions evicts all cached auth entries belonging to orgID.
func (s *Service) InvalidateOrgSessions(orgID string) {
	if c := s.currentAuthCache(); c != nil && orgID != "" {
		c.DeleteIf(func(e authCacheEntry) bool {
			return e.PrimaryOrg != nil && e.PrimaryOrg.ID == orgID
		})
	}
}

// InvalidateSessionByID evicts a specific cached session entry by session ID.
func (s *Service) InvalidateSessionByID(sessionID string) {
	if c := s.currentAuthCache(); c != nil && sessionID != "" {
		c.DeleteIf(func(e authCacheEntry) bool {
			return e.Session.ID == sessionID
		})
	}
}

// PurgeExpiredAuthArtifacts cleans up stale sessions, password resets, and expired invites.
func (s *Service) PurgeExpiredAuthArtifacts(ctx context.Context) (int64, error) {
	if s == nil || s.repo == nil {
		return 0, nil
	}
	return s.repo.PurgeExpiredAuthArtifacts(ctx)
}

// Numbering returns the numbering service instance.
func (s *Service) Numbering() *NumberingService {
	return s.numbering
}

// Orgs returns the orgs service instance.
func (s *Service) Orgs() *OrgsService {
	return s.orgs
}

// Audit returns the audit recorder instance.
func (s *Service) Audit() *AuditRecorder {
	return s.audit
}

// GenerateRandomToken generates n bytes of cryptographically secure random bytes and returns hex string.
func GenerateRandomToken(n int) (string, error) {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// HashToken computes the SHA-256 hex string of a raw token.
func HashToken(rawToken string) string {
	sum := sha256.Sum256([]byte(rawToken))
	return hex.EncodeToString(sum[:])
}

// --- Authentication ---

func slugifyOrgName(name string) string {
	lower := strings.ToLower(strings.TrimSpace(name))
	var b strings.Builder
	prevDash := false
	for _, r := range lower {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			prevDash = false
		} else if !prevDash && b.Len() > 0 {
			b.WriteByte('-')
			prevDash = true
		}
	}
	slug := strings.Trim(b.String(), "-")
	if slug == "" {
		slug = "org"
	}
	if len(slug) > 40 {
		slug = strings.Trim(slug[:40], "-")
	}
	suffix, _ := GenerateRandomToken(2)
	if suffix != "" {
		return slug + "-" + suffix
	}
	return slug
}

func defaultNameFromEmail(email string) string {
	local := strings.TrimSpace(email)
	if idx := strings.IndexByte(local, '@'); idx > 0 {
		local = local[:idx]
	}
	replacer := strings.NewReplacer(".", " ", "_", " ", "-", " ")
	parts := strings.Fields(replacer.Replace(local))
	if len(parts) == 0 {
		return "Pengguna"
	}
	for i, part := range parts {
		if len(part) > 0 {
			parts[i] = strings.ToUpper(part[:1]) + strings.ToLower(part[1:])
		}
	}
	return strings.Join(parts, " ")
}

// NormalizeWhatsApp validates and normalizes an Indonesian or international WhatsApp phone number to E.164-like +digits format.
func NormalizeWhatsApp(raw string) (string, error) {
	cleaned := strings.TrimSpace(raw)
	replacer := strings.NewReplacer(" ", "", "-", "", ".", "", "(", "", ")", "")
	cleaned = replacer.Replace(cleaned)
	if cleaned == "" {
		return "", ErrInvalidWhatsApp
	}

	hasPlus := strings.HasPrefix(cleaned, "+")
	digits := strings.TrimPrefix(cleaned, "+")
	for _, r := range digits {
		if r < '0' || r > '9' {
			return "", ErrInvalidWhatsApp
		}
	}

	if hasPlus {
		if strings.HasPrefix(digits, "0") || len(digits) < 9 || len(digits) > 15 {
			return "", ErrInvalidWhatsApp
		}
		return "+" + digits, nil
	}

	if strings.HasPrefix(digits, "0") {
		rest := strings.TrimPrefix(digits, "0")
		if len(rest) < 8 || len(rest) > 13 {
			return "", ErrInvalidWhatsApp
		}
		return "+62" + rest, nil
	}

	if strings.HasPrefix(digits, "62") {
		if len(digits) < 10 || len(digits) > 15 {
			return "", ErrInvalidWhatsApp
		}
		return "+" + digits, nil
	}

	if strings.HasPrefix(digits, "8") {
		if len(digits) < 8 || len(digits) > 13 {
			return "", ErrInvalidWhatsApp
		}
		return "+62" + digits, nil
	}

	return "", ErrInvalidWhatsApp
}

// Register creates a new client owner account, organization, membership, and active session.
func (s *Service) Register(ctx context.Context, name, orgName, email, password, whatsapp, ip, ua string) (*User, *Organization, string, string, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	name = strings.TrimSpace(name)
	orgName = strings.TrimSpace(orgName)
	if name == "" {
		name = defaultNameFromEmail(email)
	}
	if orgName == "" {
		orgName = name + " Workspace"
	}

	normalizedWA := ""
	if strings.TrimSpace(whatsapp) != "" {
		var err error
		normalizedWA, err = NormalizeWhatsApp(whatsapp)
		if err != nil {
			return nil, nil, "", "", ErrInvalidWhatsApp
		}
	}

	if s.rateLimiter != nil {
		if locked, _ := s.rateLimiter.IsLocked("ip:" + ip); locked {
			return nil, nil, "", "", ErrRateLimited
		}
	}

	if len(password) < 10 {
		return nil, nil, "", "", ErrPasswordTooShort
	}

	existing, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return nil, nil, "", "", err
	}
	if existing != nil {
		return nil, nil, "", "", ErrUserAlreadyExists
	}

	hash, err := HashPasswordContext(ctx, password)
	if err != nil {
		return nil, nil, "", "", err
	}

	rawToken, err := GenerateRandomToken(32)
	if err != nil {
		return nil, nil, "", "", fmt.Errorf("generating session token: %w", err)
	}

	userID, _ := uuid.NewV7()
	orgID, _ := uuid.NewV7()
	memberID, _ := uuid.NewV7()
	sessionID, _ := uuid.NewV7()
	now := time.Now().UTC()

	user := &User{
		ID:           userID.String(),
		Email:        email,
		Name:         name,
		Whatsapp:     normalizedWA,
		PasswordHash: hash,
		StaffRole:    "",
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	org := &Organization{
		ID:              orgID.String(),
		Name:            orgName,
		Slug:            slugifyOrgName(orgName),
		Status:          OrgStatusActive,
		ActiveSlotLimit: 1,
		CreatedAt:       now,
		UpdatedAt:       now,
	}
	membership := &Membership{
		ID:        memberID.String(),
		UserID:    user.ID,
		OrgID:     org.ID,
		Role:      RoleClientOwner,
		CreatedAt: now,
		UpdatedAt: now,
	}
	session := &Session{
		ID:         sessionID.String(),
		UserID:     user.ID,
		TokenHash:  HashToken(rawToken),
		IPAddress:  ip,
		UserAgent:  ua,
		ExpiresAt:  now.Add(30 * 24 * time.Hour),
		LastSeenAt: now,
		CreatedAt:  now,
	}

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := s.repo.CreateUser(ctx, tx, user); err != nil {
			return err
		}
		if err := s.repo.CreateOrg(ctx, tx, org); err != nil {
			return err
		}
		if err := s.repo.CreateMembership(ctx, tx, membership); err != nil {
			return err
		}
		if err := tx.Create(session).Error; err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		return nil, nil, "", "", err
	}

	_ = s.audit.Log(ctx, nil, &org.ID, &user.ID, "AUTH_REGISTER", "user", user.ID, map[string]string{"org_slug": org.Slug}, ip, ua)
	return user, org, RoleClientOwner, rawToken, nil
}

// Login authenticates a user and returns a new session.
func (s *Service) Login(ctx context.Context, email, password, ip, ua string) (*User, *Organization, string, string, error) {
	return s.LoginWithContact(ctx, email, password, "", ip, ua)
}

// LoginWithContact authenticates a user and optionally updates their WhatsApp contact number if provided.
func (s *Service) LoginWithContact(ctx context.Context, email, password, whatsapp, ip, ua string) (*User, *Organization, string, string, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	normalizedWA := ""
	if strings.TrimSpace(whatsapp) != "" {
		var err error
		normalizedWA, err = NormalizeWhatsApp(whatsapp)
		if err != nil {
			return nil, nil, "", "", ErrInvalidWhatsApp
		}
	}

	// Check rate limiter by IP and by Email
	if locked, _ := s.rateLimiter.IsLocked("ip:" + ip); locked {
		return nil, nil, "", "", ErrRateLimited
	}
	if locked, _ := s.rateLimiter.IsLocked("email:" + email); locked {
		return nil, nil, "", "", ErrRateLimited
	}

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return nil, nil, "", "", err
	}

	if user == nil {
		s.rateLimiter.RecordFailure("ip:" + ip)
		s.rateLimiter.RecordFailure("email:" + email)
		return nil, nil, "", "", ErrInvalidCredentials
	}

	if user.Status == UserStatusSuspended {
		return nil, nil, "", "", ErrUserSuspended
	}

	valid, err := VerifyPasswordContext(ctx, password, user.PasswordHash)
	if err != nil {
		if errors.Is(err, ErrServerBusy) || errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
			return nil, nil, "", "", err
		}
		s.rateLimiter.RecordFailure("ip:" + ip)
		s.rateLimiter.RecordFailure("email:" + email)
		return nil, nil, "", "", ErrInvalidCredentials
	}
	if !valid {
		s.rateLimiter.RecordFailure("ip:" + ip)
		s.rateLimiter.RecordFailure("email:" + email)
		return nil, nil, "", "", ErrInvalidCredentials
	}

	// Login successful: reset rate limiter
	s.rateLimiter.RecordSuccess("ip:" + ip)
	s.rateLimiter.RecordSuccess("email:" + email)

	if normalizedWA != "" && user.Whatsapp != normalizedWA {
		if err := s.repo.UpdateUserWhatsapp(ctx, nil, user.ID, normalizedWA); err == nil {
			user.Whatsapp = normalizedWA
		}
	}

	// Determine organization and membership
	var primaryOrg *Organization
	var clientRole string

	if user.StaffRole == "" {
		memberships, err := s.repo.FindMembershipsByUserID(ctx, user.ID)
		if err != nil {
			return nil, nil, "", "", err
		}

		if len(memberships) > 0 {
			// Find first active org
			var activeMembership *Membership
			allSuspended := true

			for _, m := range memberships {
				if m.Org != nil {
					if m.Org.Status == OrgStatusActive {
						activeMembership = &m
						allSuspended = false
						break
					}
				}
			}

			if allSuspended {
				return nil, nil, "", "", ErrOrgSuspended
			}

			if activeMembership != nil {
				primaryOrg = activeMembership.Org
				clientRole = activeMembership.Role
			}
		}
	}

	// Create new session (token 32 bytes)
	rawToken, err := GenerateRandomToken(32)
	if err != nil {
		return nil, nil, "", "", fmt.Errorf("generating session token: %w", err)
	}

	sessionID, _ := uuid.NewV7()
	now := time.Now().UTC()
	session := Session{
		ID:         sessionID.String(),
		UserID:     user.ID,
		TokenHash:  HashToken(rawToken),
		IPAddress:  ip,
		UserAgent:  ua,
		ExpiresAt:  now.Add(30 * 24 * time.Hour), // 30 days absolute
		LastSeenAt: now,
		CreatedAt:  now,
	}

	if err := s.repo.CreateSession(ctx, &session); err != nil {
		return nil, nil, "", "", fmt.Errorf("creating session: %w", err)
	}

	var orgID *string
	if primaryOrg != nil {
		orgID = &primaryOrg.ID
	}
	_ = s.audit.Log(ctx, nil, orgID, &user.ID, "AUTH_LOGIN", "session", session.ID, nil, ip, ua)

	return user, primaryOrg, clientRole, rawToken, nil
}

// Logout terminates the current session.
func (s *Service) Logout(ctx context.Context, sessionID, userID string, orgID *string, ip, ua string) error {
	if err := s.repo.DeleteSession(ctx, sessionID); err != nil {
		return err
	}
	s.InvalidateSessionByID(sessionID)
	_ = s.audit.Log(ctx, nil, orgID, &userID, "AUTH_LOGOUT", "session", sessionID, nil, ip, ua)
	return nil
}

func (s *Service) touchSessionLastSeen(ctx context.Context, sessionID string, dbLastSeen, now time.Time) {
	if now.Sub(dbLastSeen) <= 2*time.Minute {
		return
	}
	s.lastSeenMu.Lock()
	if len(s.lastSeenTouch) > 4096 {
		cutoff := now.Add(-5 * time.Minute)
		for k, ts := range s.lastSeenTouch {
			if ts.Before(cutoff) {
				delete(s.lastSeenTouch, k)
			}
		}
	}
	if prev, ok := s.lastSeenTouch[sessionID]; ok && now.Sub(prev) <= 2*time.Minute {
		s.lastSeenMu.Unlock()
		return
	}
	s.lastSeenTouch[sessionID] = now
	s.lastSeenMu.Unlock()

	_ = s.repo.UpdateSessionLastSeen(ctx, sessionID)
}

func (s *Service) loadAuthEntry(ctx context.Context, tokenHash string) (authCacheEntry, error) {
	session, err := s.repo.FindSessionByTokenHash(ctx, tokenHash)
	if err != nil || session == nil {
		return authCacheEntry{}, ErrInvalidCredentials
	}

	now := time.Now().UTC()
	if now.After(session.ExpiresAt) || now.Sub(session.LastSeenAt) > 7*24*time.Hour {
		_ = s.repo.DeleteSession(ctx, session.ID)
		return authCacheEntry{}, ErrInvalidCredentials
	}

	user := session.User
	if user == nil {
		user, err = s.repo.FindUserByID(ctx, session.UserID)
		if err != nil || user == nil {
			return authCacheEntry{}, ErrInvalidCredentials
		}
	}

	if user.Status == UserStatusSuspended {
		return authCacheEntry{}, ErrUserSuspended
	}

	var primaryOrg *Organization
	var clientRole string

	if user.StaffRole == "" {
		memberships, err := s.repo.FindMembershipsByUserID(ctx, user.ID)
		if err != nil {
			return authCacheEntry{}, err
		}

		if len(memberships) > 0 {
			var activeMembership *Membership
			allSuspended := true

			for _, m := range memberships {
				if m.Org != nil && m.Org.Status == OrgStatusActive {
					activeMembership = &m
					allSuspended = false
					break
				}
			}

			if allSuspended {
				return authCacheEntry{}, ErrOrgSuspended
			}

			if activeMembership != nil {
				orgCopy := *activeMembership.Org
				primaryOrg = &orgCopy
				clientRole = activeMembership.Role
			}
		}
	}

	sessCopy := *session
	sessCopy.User = nil
	return authCacheEntry{
		Session:    sessCopy,
		User:       *user,
		PrimaryOrg: primaryOrg,
		ClientRole: clientRole,
	}, nil
}

// AuthenticateToken verifies a session token, enforces 30-day absolute & 7-day idle timeout, and touches last_seen.
func (s *Service) AuthenticateToken(ctx context.Context, rawToken string) (*Session, *User, *Organization, string, error) {
	tokenHash := HashToken(rawToken)

	var entry authCacheEntry
	var err error
	if ac := s.currentAuthCache(); ac != nil {
		entry, err = ac.GetOrLoad(ctx, tokenHash, func(loadCtx context.Context) (authCacheEntry, error) {
			return s.loadAuthEntry(loadCtx, tokenHash)
		})
	} else {
		entry, err = s.loadAuthEntry(ctx, tokenHash)
	}
	if err != nil {
		return nil, nil, nil, "", err
	}

	now := time.Now().UTC()
	if now.After(entry.Session.ExpiresAt) || now.Sub(entry.Session.LastSeenAt) > 7*24*time.Hour {
		if ac := s.currentAuthCache(); ac != nil {
			ac.Delete(tokenHash)
		}
		_ = s.repo.DeleteSession(ctx, entry.Session.ID)
		return nil, nil, nil, "", ErrInvalidCredentials
	}

	s.touchSessionLastSeen(ctx, entry.Session.ID, entry.Session.LastSeenAt, now)

	sess := entry.Session
	usr := entry.User
	return &sess, &usr, entry.PrimaryOrg, entry.ClientRole, nil
}

// ForgotPassword initiates a password reset flow without leaking email existence.
func (s *Service) ForgotPassword(ctx context.Context, email, resetBaseURL, ip, ua string) error {
	email = strings.ToLower(strings.TrimSpace(email))

	// Check rate limiter
	if locked, _ := s.rateLimiter.IsLocked("ip:" + ip); locked {
		return ErrRateLimited
	}

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return err
	}

	if user != nil {
		rawToken, err := GenerateRandomToken(32)
		if err != nil {
			return err
		}

		resetID, _ := uuid.NewV7()
		now := time.Now().UTC()
		pr := PasswordReset{
			ID:        resetID.String(),
			UserID:    user.ID,
			TokenHash: HashToken(rawToken),
			ExpiresAt: now.Add(1 * time.Hour), // 1 hour validity
			CreatedAt: now,
		}

		if err := s.repo.CreatePasswordReset(ctx, nil, &pr); err != nil {
			return err
		}

		resetURL := fmt.Sprintf("%s?token=%s", resetBaseURL, rawToken)
		s.notifier.SendPasswordReset(ctx, user.Email, user.Name, resetURL)
		_ = s.audit.Log(ctx, nil, nil, &user.ID, "AUTH_PASSWORD_FORGOT", "user", user.ID, nil, ip, ua)
	}

	return nil
}

// ResetPassword completes a password reset using a reset token, revoking all sessions atomically.
func (s *Service) ResetPassword(ctx context.Context, rawToken, newPassword, ip, ua string) error {
	if len(newPassword) < 10 {
		return ErrPasswordTooShort
	}

	tokenHash := HashToken(rawToken)
	prPreview, err := s.repo.FindPasswordResetByTokenHash(ctx, tokenHash)
	if err != nil || prPreview == nil {
		return ErrInvalidResetToken
	}
	if prPreview.UsedAt != nil || time.Now().UTC().After(prPreview.ExpiresAt) {
		return ErrInvalidResetToken
	}

	// Perform expensive Argon2id hashing outside DB transaction/locks
	hash, err := HashPasswordContext(ctx, newPassword)
	if err != nil {
		return err
	}

	var targetUserID string
	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		pr, lErr := s.repo.LockPasswordResetByTokenHashForUpdate(ctx, tx, tokenHash)
		if lErr != nil {
			return lErr
		}
		if pr == nil || pr.UsedAt != nil || time.Now().UTC().After(pr.ExpiresAt) {
			return ErrInvalidResetToken
		}
		targetUserID = pr.UserID

		if err := s.repo.UpdateUserPassword(ctx, tx, pr.UserID, hash); err != nil {
			return err
		}
		if err := s.repo.MarkPasswordResetUsed(ctx, tx, pr.ID); err != nil {
			return err
		}
		if err := s.repo.RevokeAllUserSessionsTx(ctx, tx, pr.UserID); err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		return err
	}

	s.InvalidateUserSessions(targetUserID)
	_ = s.audit.Log(ctx, nil, nil, &targetUserID, "AUTH_PASSWORD_RESET", "user", targetUserID, nil, ip, ua)
	return nil
}

// ChangePassword changes the current user's password, revoking other sessions atomically.
func (s *Service) ChangePassword(ctx context.Context, userID, currentSessionID, currentPassword, newPassword, ip, ua string) error {
	if len(newPassword) < 10 {
		return ErrPasswordTooShort
	}

	user, err := s.repo.FindUserByID(ctx, userID)
	if err != nil || user == nil {
		return ErrInvalidCredentials
	}

	valid, err := VerifyPasswordContext(ctx, currentPassword, user.PasswordHash)
	if err != nil {
		if errors.Is(err, ErrServerBusy) || errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
			return err
		}
		return ErrInvalidCredentials
	}
	if !valid {
		return ErrInvalidCredentials
	}

	hash, err := HashPasswordContext(ctx, newPassword)
	if err != nil {
		return err
	}

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := s.repo.UpdateUserPassword(ctx, tx, user.ID, hash); err != nil {
			return err
		}
		if err := s.repo.RevokeOtherUserSessionsTx(ctx, tx, user.ID, currentSessionID); err != nil {
			return err
		}
		return nil
	})
	if err != nil {
		return err
	}

	s.InvalidateUserSessions(user.ID)
	_ = s.audit.Log(ctx, nil, nil, &user.ID, "AUTH_PASSWORD_CHANGE", "user", user.ID, nil, ip, ua)
	return nil
}

// UpdateProfile updates the authenticated user's display name and WhatsApp contact number.
func (s *Service) UpdateProfile(ctx context.Context, userID, name, whatsapp, ip, ua string) (*User, error) {
	cleanName := strings.TrimSpace(name)
	if len(cleanName) < 2 {
		return nil, fmt.Errorf("name too short")
	}

	normalizedWA := ""
	if strings.TrimSpace(whatsapp) != "" {
		var err error
		normalizedWA, err = NormalizeWhatsApp(whatsapp)
		if err != nil {
			return nil, ErrInvalidWhatsApp
		}
	}

	updated, err := s.repo.UpdateUserProfile(ctx, userID, cleanName, normalizedWA)
	if err != nil {
		return nil, err
	}
	if updated == nil {
		return nil, gorm.ErrRecordNotFound
	}

	s.InvalidateUserSessions(userID)
	_ = s.audit.Log(ctx, nil, nil, &userID, "USER_PROFILE_UPDATE", "user", userID, map[string]string{"name": cleanName, "whatsapp": normalizedWA}, ip, ua)
	return updated, nil
}

// SupportContact exposes the configured GiLabs admin WhatsApp contact for authenticated users.
type SupportContact struct {
	AdminName string `json:"admin_name"`
	Whatsapp  string `json:"whatsapp"`
	WaURL     string `json:"wa_url"`
}

// GetAdminSupportContact retrieves the primary active staff_admin WhatsApp number configured in admin profile settings.
func (s *Service) GetAdminSupportContact(ctx context.Context) (*SupportContact, error) {
	admin, err := s.repo.FindActiveAdminWithWhatsApp(ctx)
	if err != nil {
		return nil, err
	}
	if admin == nil || strings.TrimSpace(admin.Whatsapp) == "" {
		return &SupportContact{}, nil
	}
	digits := strings.TrimPrefix(strings.TrimSpace(admin.Whatsapp), "+")
	waURL := ""
	if digits != "" {
		waURL = "https://wa.me/" + digits
	}
	return &SupportContact{
		AdminName: admin.Name,
		Whatsapp:  admin.Whatsapp,
		WaURL:     waURL,
	}, nil
}

// --- Invites ---

// PreviewInvite returns preview information for an invitation token.
func (s *Service) PreviewInvite(ctx context.Context, rawToken string) (*Invite, error) {
	tokenHash := HashToken(rawToken)
	invite, err := s.repo.FindInviteByTokenHash(ctx, tokenHash)
	if err != nil || invite == nil {
		return nil, ErrInviteNotFound
	}

	if invite.AcceptedAt != nil || time.Now().UTC().After(invite.ExpiresAt) {
		return nil, ErrInviteNotFound
	}

	return invite, nil
}

// AcceptInvite accepts an invitation, creating a new user or linking an existing user, and creates a session.
func (s *Service) AcceptInvite(ctx context.Context, rawToken, name, password, ip, ua string) (*User, *Organization, string, string, error) {
	return s.AcceptInviteWithContact(ctx, rawToken, name, password, "", ip, ua)
}

// AcceptInviteWithContact accepts an invitation and stores an optional or required WhatsApp contact number.
func (s *Service) AcceptInviteWithContact(ctx context.Context, rawToken, name, password, whatsapp, ip, ua string) (*User, *Organization, string, string, error) {
	normalizedWA := ""
	if strings.TrimSpace(whatsapp) != "" {
		var err error
		normalizedWA, err = NormalizeWhatsApp(whatsapp)
		if err != nil {
			return nil, nil, "", "", ErrInvalidWhatsApp
		}
	}

	invitePreview, err := s.PreviewInvite(ctx, rawToken)
	if err != nil {
		return nil, nil, "", "", err
	}

	// Pre-hash new user password outside DB transaction if user does not exist yet
	existingPreview, err := s.repo.FindUserByEmail(ctx, invitePreview.Email)
	if err != nil {
		return nil, nil, "", "", err
	}
	var preHashedPassword string
	if existingPreview == nil {
		if len(password) < 10 {
			return nil, nil, "", "", ErrPasswordTooShort
		}
		preHashedPassword, err = HashPasswordContext(ctx, password)
		if err != nil {
			return nil, nil, "", "", err
		}
	}

	rawSessionToken, err := GenerateRandomToken(32)
	if err != nil {
		return nil, nil, "", "", err
	}

	tokenHash := HashToken(rawToken)
	var outUser *User
	var outInvite *Invite

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		invite, lErr := s.repo.LockInviteByTokenHashForUpdate(ctx, tx, tokenHash)
		if lErr != nil {
			return lErr
		}
		if invite == nil || invite.AcceptedAt != nil || time.Now().UTC().After(invite.ExpiresAt) {
			return ErrInviteNotFound
		}

		user, uErr := s.repo.FindUserByEmailTx(ctx, tx, invite.Email)
		if uErr != nil {
			return uErr
		}

		if user == nil {
			if preHashedPassword == "" {
				return ErrPasswordTooShort
			}
			userID, _ := uuid.NewV7()
			now := time.Now().UTC()
			user = &User{
				ID:           userID.String(),
				Email:        invite.Email,
				Name:         strings.TrimSpace(name),
				Whatsapp:     normalizedWA,
				PasswordHash: preHashedPassword,
				StaffRole:    "",
				CreatedAt:    now,
				UpdatedAt:    now,
			}
			if err := s.repo.CreateUser(ctx, tx, user); err != nil {
				return err
			}
		} else if normalizedWA != "" && user.Whatsapp != normalizedWA {
			if err := s.repo.UpdateUserWhatsapp(ctx, tx, user.ID, normalizedWA); err != nil {
				return err
			}
			user.Whatsapp = normalizedWA
		}

		existingM, mErr := s.repo.FindMembershipTx(ctx, tx, invite.OrgID, user.ID)
		if mErr != nil {
			return mErr
		}
		if existingM == nil {
			mID, _ := uuid.NewV7()
			now := time.Now().UTC()
			newM := Membership{
				ID:        mID.String(),
				UserID:    user.ID,
				OrgID:     invite.OrgID,
				Role:      invite.Role,
				CreatedAt: now,
				UpdatedAt: now,
			}
			if err := s.repo.CreateMembership(ctx, tx, &newM); err != nil {
				return err
			}
		}

		if err := s.repo.MarkInviteAccepted(ctx, tx, invite.ID); err != nil {
			return err
		}

		sessionID, _ := uuid.NewV7()
		now := time.Now().UTC()
		session := Session{
			ID:         sessionID.String(),
			UserID:     user.ID,
			TokenHash:  HashToken(rawSessionToken),
			IPAddress:  ip,
			UserAgent:  ua,
			ExpiresAt:  now.Add(30 * 24 * time.Hour),
			LastSeenAt: now,
			CreatedAt:  now,
		}
		if err := tx.Create(&session).Error; err != nil {
			return err
		}

		outUser = user
		outInvite = invite
		return nil
	})
	if err != nil {
		return nil, nil, "", "", err
	}

	s.InvalidateUserSessions(outUser.ID)
	_ = s.audit.Log(ctx, nil, &outInvite.OrgID, &outUser.ID, "INVITE_ACCEPTED", "invite", outInvite.ID, nil, ip, ua)

	return outUser, outInvite.Org, outInvite.Role, rawSessionToken, nil
}

// --- Organizations & Team ---

// UpdateCurrentOrg updates current organization details (e.g. name).
func (s *Service) UpdateCurrentOrg(ctx context.Context, orgID, userID, newName, ip, ua string) (*Organization, error) {
	org, err := s.repo.FindOrgByID(ctx, orgID)
	if err != nil || org == nil {
		return nil, gorm.ErrRecordNotFound
	}

	org.Name = strings.TrimSpace(newName)
	org.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateOrg(ctx, org); err != nil {
		return nil, err
	}

	s.InvalidateOrgSessions(orgID)
	_ = s.audit.Log(ctx, nil, &orgID, &userID, "ORG_UPDATE", "org", org.ID, map[string]string{"name": org.Name}, ip, ua)
	return org, nil
}

// ListTeam returns all members and active invites for an organization.
func (s *Service) ListTeam(ctx context.Context, orgID string) ([]Membership, []Invite, error) {
	members, err := s.repo.ListMembers(ctx, orgID)
	if err != nil {
		return nil, nil, err
	}

	invites, err := s.repo.ListInvites(ctx, orgID)
	if err != nil {
		return nil, nil, err
	}

	return members, invites, nil
}

// InviteTeamMember creates an invite to an organization and dispatches an email.
func (s *Service) InviteTeamMember(ctx context.Context, orgID, invitedByUserID, email, role, inviteURLBase, ip, ua string) (*Invite, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	if role != RoleClientOwner && role != RoleClientMember {
		return nil, fmt.Errorf("invalid role: %s", role)
	}

	org, err := s.repo.FindOrgByID(ctx, orgID)
	if err != nil || org == nil {
		return nil, gorm.ErrRecordNotFound
	}

	rawToken, err := GenerateRandomToken(32)
	if err != nil {
		return nil, err
	}

	inviteID, _ := uuid.NewV7()
	now := time.Now().UTC()
	invite := Invite{
		ID:        inviteID.String(),
		OrgID:     orgID,
		Email:     email,
		Role:      role,
		TokenHash: HashToken(rawToken),
		InvitedBy: invitedByUserID,
		ExpiresAt: now.Add(7 * 24 * time.Hour), // 7 days
		CreatedAt: now,
		Org:       org,
	}

	if err := s.repo.CreateInvite(ctx, nil, &invite); err != nil {
		return nil, err
	}

	inviteURL := fmt.Sprintf("%s?token=%s", inviteURLBase, rawToken)
	s.notifier.SendInvite(ctx, email, org.Name, role, inviteURL)

	_ = s.audit.Log(ctx, nil, &orgID, &invitedByUserID, "TEAM_INVITE_CREATED", "invite", invite.ID, map[string]string{"email": email, "role": role}, ip, ua)
	return &invite, nil
}

// DeleteInvite removes an invitation.
func (s *Service) DeleteInvite(ctx context.Context, orgID, userID, inviteID, ip, ua string) error {
	if err := s.repo.DeleteInvite(ctx, orgID, inviteID); err != nil {
		return err
	}
	_ = s.audit.Log(ctx, nil, &orgID, &userID, "TEAM_INVITE_DELETED", "invite", inviteID, nil, ip, ua)
	return nil
}

// UpdateMemberRole updates a member's role with last-owner protection serialized via FOR UPDATE locks.
func (s *Service) UpdateMemberRole(ctx context.Context, orgID, userID, membershipID, newRole, ip, ua string) error {
	if newRole != RoleClientOwner && newRole != RoleClientMember {
		return fmt.Errorf("invalid role: %s", newRole)
	}

	var targetUserID string
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		ownerIDs, err := s.repo.LockOrgOwnerIDsForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}

		m, err := s.repo.FindMembershipByIDTx(ctx, tx, orgID, membershipID)
		if err != nil || m == nil {
			return gorm.ErrRecordNotFound
		}
		targetUserID = m.UserID

		if m.Role == RoleClientOwner && newRole == RoleClientMember && len(ownerIDs) <= 1 {
			return ErrLastOwnerCannotBeDemoted
		}

		return s.repo.UpdateMembershipRoleTx(ctx, tx, orgID, membershipID, newRole)
	})
	if err != nil {
		return err
	}

	s.InvalidateUserSessions(targetUserID)
	_ = s.audit.Log(ctx, nil, &orgID, &userID, "TEAM_ROLE_CHANGED", "membership", membershipID, map[string]string{"new_role": newRole}, ip, ua)
	return nil
}

// DeleteMember removes a member from the organization with last-owner protection serialized via FOR UPDATE locks.
func (s *Service) DeleteMember(ctx context.Context, orgID, userID, membershipID, ip, ua string) error {
	var targetUserID string
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		ownerIDs, err := s.repo.LockOrgOwnerIDsForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}

		m, err := s.repo.FindMembershipByIDTx(ctx, tx, orgID, membershipID)
		if err != nil || m == nil {
			return gorm.ErrRecordNotFound
		}
		targetUserID = m.UserID

		if m.Role == RoleClientOwner && len(ownerIDs) <= 1 {
			return ErrLastOwnerCannotBeRemoved
		}

		return s.repo.DeleteMembershipTx(ctx, tx, orgID, membershipID)
	})
	if err != nil {
		return err
	}

	s.InvalidateUserSessions(targetUserID)
	_ = s.audit.Log(ctx, nil, &orgID, &userID, "TEAM_MEMBER_REMOVED", "membership", membershipID, nil, ip, ua)
	return nil
}

// --- Staff Services ---

// ListOrgs lists organizations with optional search query, status filter, real-orgs flag, and pagination.
func (s *Service) ListOrgs(ctx context.Context, page, perPage int, q, status string, realOrgsOnly bool) ([]Organization, int64, error) {
	return s.repo.ListOrgs(ctx, page, perPage, q, status, realOrgsOnly)
}

// CreateOrg creates a new client organization.
func (s *Service) CreateOrg(ctx context.Context, staffUserID, name, slug string, slotLimit int, ip, ua string) (*Organization, error) {
	if slotLimit < 1 {
		slotLimit = 1
	}

	id, _ := uuid.NewV7()
	now := time.Now().UTC()
	org := Organization{
		ID:              id.String(),
		Name:            strings.TrimSpace(name),
		Slug:            strings.ToLower(strings.TrimSpace(slug)),
		Status:          OrgStatusActive,
		ActiveSlotLimit: slotLimit,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if err := s.repo.CreateOrg(ctx, nil, &org); err != nil {
		return nil, err
	}

	_ = s.audit.Log(ctx, nil, &org.ID, &staffUserID, "STAFF_ORG_CREATE", "org", org.ID, map[string]any{"slug": org.Slug, "active_slot_limit": org.ActiveSlotLimit}, ip, ua)
	return &org, nil
}

// GetOrg retrieves an organization by ID.
func (s *Service) GetOrg(ctx context.Context, id string) (*Organization, error) {
	org, err := s.repo.FindOrgByID(ctx, id)
	if err != nil || org == nil {
		return nil, gorm.ErrRecordNotFound
	}
	return org, nil
}

// UpdateOrg updates an organization's metadata or status.
func (s *Service) UpdateOrg(ctx context.Context, staffUserID, id string, name, status *string, slotLimit *int, ip, ua string) (*Organization, error) {
	org, err := s.repo.FindOrgByID(ctx, id)
	if err != nil || org == nil {
		return nil, gorm.ErrRecordNotFound
	}

	changes := make(map[string]any)
	if name != nil && *name != "" {
		org.Name = strings.TrimSpace(*name)
		changes["name"] = org.Name
	}
	if status != nil && (*status == OrgStatusActive || *status == OrgStatusSuspended) {
		org.Status = *status
		changes["status"] = org.Status
	}
	if slotLimit != nil && *slotLimit >= 1 {
		org.ActiveSlotLimit = *slotLimit
		changes["active_slot_limit"] = org.ActiveSlotLimit
	}

	org.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateOrg(ctx, org); err != nil {
		return nil, err
	}

	s.InvalidateOrgSessions(org.ID)
	_ = s.audit.Log(ctx, nil, &org.ID, &staffUserID, "STAFF_ORG_UPDATE", "org", org.ID, changes, ip, ua)
	return org, nil
}

// InviteFirstOwner invites the first client owner to an organization.
func (s *Service) InviteFirstOwner(ctx context.Context, staffUserID, orgID, email, inviteURLBase, ip, ua string) (*Invite, error) {
	return s.InviteTeamMember(ctx, orgID, staffUserID, email, RoleClientOwner, inviteURLBase, ip, ua)
}

// ListAuditLogs lists audit logs for staff inspection.
func (s *Service) ListAuditLogs(ctx context.Context, orgID *string, action, from, to string, page, perPage int) ([]AuditLog, int64, error) {
	return s.repo.ListAuditLogs(ctx, orgID, action, from, to, page, perPage)
}

// CreateStaff creates or updates a staff user (used by CLI create-staff). Idempotent.
func (s *Service) CreateStaff(ctx context.Context, email, name, password, staffRole string) (*User, error) {
	if len(password) < 10 {
		return nil, ErrPasswordTooShort
	}
	if staffRole != StaffRoleAdmin && staffRole != StaffRoleEngineer {
		staffRole = StaffRoleAdmin
	}

	email = strings.ToLower(strings.TrimSpace(email))
	hash, err := HashPasswordContext(ctx, password)
	if err != nil {
		return nil, err
	}

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	if user == nil {
		id, _ := uuid.NewV7()
		user = &User{
			ID:           id.String(),
			Email:        email,
			Name:         strings.TrimSpace(name),
			PasswordHash: hash,
			StaffRole:    staffRole,
			CreatedAt:    now,
			UpdatedAt:    now,
		}
		if err := s.repo.CreateUser(ctx, nil, user); err != nil {
			return nil, err
		}
	} else {
		user.Name = strings.TrimSpace(name)
		user.StaffRole = staffRole
		user.PasswordHash = hash
		user.UpdatedAt = now
		if err := s.repo.DB().WithContext(ctx).Save(user).Error; err != nil {
			return nil, err
		}
	}

	s.InvalidateUserSessions(user.ID)
	_ = s.audit.Log(ctx, nil, nil, &user.ID, "STAFF_USER_UPSERT", "user", user.ID, map[string]string{"staff_role": staffRole}, "cli", "cli")
	return user, nil
}

// DevUserSeed describes a development-only default user to be upserted on startup.
type DevUserSeed struct {
	Email    string
	Name     string
	Password string
	Role     string
}

// SyncDevUser idempotently creates or updates a development user (staff or client) and ensures
// client users have an active membership in the default dev organization.
func (s *Service) SyncDevUser(ctx context.Context, seed DevUserSeed) (*User, error) {
	email := strings.ToLower(strings.TrimSpace(seed.Email))
	if email == "" || seed.Password == "" {
		return nil, nil
	}

	hash, err := HashPasswordContext(ctx, seed.Password)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()

	if seed.Role == StaffRoleAdmin || seed.Role == StaffRoleEngineer {
		user, err := s.repo.FindUserByEmail(ctx, email)
		if err != nil {
			return nil, err
		}
		if user == nil {
			id, _ := uuid.NewV7()
			user = &User{
				ID:           id.String(),
				Email:        email,
				Name:         strings.TrimSpace(seed.Name),
				PasswordHash: hash,
				StaffRole:    seed.Role,
				CreatedAt:    now,
				UpdatedAt:    now,
			}
			if err := s.repo.CreateUser(ctx, nil, user); err != nil {
				return nil, err
			}
		} else {
			user.Name = strings.TrimSpace(seed.Name)
			user.StaffRole = seed.Role
			user.PasswordHash = hash
			user.UpdatedAt = now
			if err := s.repo.DB().WithContext(ctx).Save(user).Error; err != nil {
				return nil, err
			}
		}
		return user, nil
	}

	if seed.Role != RoleClientOwner && seed.Role != RoleClientMember {
		return nil, fmt.Errorf("invalid dev user role: %s", seed.Role)
	}

	// Ensure default dev organization exists
	const devOrgSlug = "gilabs-dev-org"
	org, err := s.repo.FindOrgBySlug(ctx, devOrgSlug)
	if err != nil {
		return nil, err
	}
	if org == nil {
		orgID, _ := uuid.NewV7()
		org = &Organization{
			ID:              orgID.String(),
			Name:            "GiLabs Dev Org",
			Slug:            devOrgSlug,
			Status:          "active",
			ActiveSlotLimit: 3,
			CreatedAt:       now,
			UpdatedAt:       now,
		}
		if err := s.repo.CreateOrg(ctx, nil, org); err != nil {
			return nil, err
		}
	}

	user, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return nil, err
	}
	if user == nil {
		id, _ := uuid.NewV7()
		user = &User{
			ID:           id.String(),
			Email:        email,
			Name:         strings.TrimSpace(seed.Name),
			PasswordHash: hash,
			StaffRole:    "",
			CreatedAt:    now,
			UpdatedAt:    now,
		}
		if err := s.repo.CreateUser(ctx, nil, user); err != nil {
			return nil, err
		}
	} else {
		user.Name = strings.TrimSpace(seed.Name)
		user.StaffRole = ""
		user.PasswordHash = hash
		user.UpdatedAt = now
		if err := s.repo.DB().WithContext(ctx).Save(user).Error; err != nil {
			return nil, err
		}
	}

	membership, err := s.repo.FindMembership(ctx, org.ID, user.ID)
	if err != nil {
		return nil, err
	}
	if membership == nil {
		mID, _ := uuid.NewV7()
		membership = &Membership{
			ID:        mID.String(),
			OrgID:     org.ID,
			UserID:    user.ID,
			Role:      seed.Role,
			CreatedAt: now,
			UpdatedAt: now,
		}
		if err := s.repo.CreateMembership(ctx, nil, membership); err != nil {
			return nil, err
		}
	} else if membership.Role != seed.Role {
		if err := s.repo.UpdateMembershipRole(ctx, org.ID, membership.ID, seed.Role); err != nil {
			return nil, err
		}
	}

	return user, nil
}

// GetNotificationPreferences returns the full catalog of notification options and current user states.
func (s *Service) GetNotificationPreferences(ctx context.Context, userID string) ([]NotificationPreferenceDTO, error) {
	type prefCatalogItem struct {
		Key         string
		Label       string
		Description string
		Category    string
		IsSecurity  bool
	}

	itemFeedback := prefCatalogItem{
		Key:         PrefKeyFeedback,
		Label:       "Masukan & Keluhan Pengguna",
		Description: "Notifikasi email saat klien atau tim mengirim masukan atau keluhan portal.",
		Category:    "feedback",
		IsSecurity:  false,
	}
	itemRequest := prefCatalogItem{
		Key:         PrefKeyRequestStatus,
		Label:       "Project, Konsultasi & Perubahan",
		Description: "Notifikasi email saat ada project baru, pembaruan estimasi/fitur, brief konsultasi, atau change request.",
		Category:    "backlog",
		IsSecurity:  false,
	}
	itemChat := prefCatalogItem{
		Key:         PrefKeyWorkspaceChat,
		Label:       "Diskusi & Berkas Workspace",
		Description: "Notifikasi email saat terdapat pesan baru yang belum dibaca atau berkas baru diunggah di workspace.",
		Category:    "workspace",
		IsSecurity:  false,
	}
	itemInvoice := prefCatalogItem{
		Key:         PrefKeyInvoiceCreated,
		Label:       "Tagihan Baru Diterbitkan",
		Description: "Notifikasi email saat faktur tagihan langganan baru diterbitkan.",
		Category:    "billing",
		IsSecurity:  false,
	}
	itemPayment := prefCatalogItem{
		Key:         PrefKeyPaymentReviewed,
		Label:       "Hasil Tinjauan Pembayaran",
		Description: "Notifikasi email saat bukti pembayaran tagihan Anda dikonfirmasi atau ditolak oleh staf.",
		Category:    "billing",
		IsSecurity:  false,
	}
	itemInvite := prefCatalogItem{
		Key:         PrefKeyAuthInvite,
		Label:       "Undangan Organisasi & Tim",
		Description: "Email keamanan penting saat Anda diundang ke sebuah organisasi (tidak dapat dimatikan).",
		Category:    "security",
		IsSecurity:  true,
	}
	itemReset := prefCatalogItem{
		Key:         PrefKeyPasswordReset,
		Label:       "Atur Ulang Kata Sandi Akun",
		Description: "Email keamanan untuk verifikasi pengaturan ulang kata sandi akun (tidak dapat dimatikan).",
		Category:    "security",
		IsSecurity:  true,
	}

	user, _ := s.repo.FindUserByID(ctx, userID)
	var catalog []prefCatalogItem
	if user != nil && user.StaffRole == StaffRoleAdmin {
		catalog = []prefCatalogItem{itemFeedback, itemInvoice, itemPayment, itemInvite, itemReset}
	} else if user != nil && user.StaffRole == StaffRoleEngineer {
		catalog = []prefCatalogItem{itemRequest, itemChat, itemInvite, itemReset}
	} else {
		catalog = []prefCatalogItem{itemRequest, itemChat, itemInvoice, itemPayment, itemInvite, itemReset}
	}

	userPrefs, err := s.repo.GetNotificationPrefs(ctx, userID)
	if err != nil {
		return nil, err
	}

	enabledMap := make(map[string]bool)
	for _, p := range userPrefs {
		enabledMap[p.Key] = p.Enabled
	}

	result := make([]NotificationPreferenceDTO, 0, len(catalog))
	for _, item := range catalog {
		enabled := true
		if item.IsSecurity {
			enabled = true
		} else if val, exists := enabledMap[item.Key]; exists {
			enabled = val
		}

		result = append(result, NotificationPreferenceDTO{
			Key:         item.Key,
			Label:       item.Label,
			Description: item.Description,
			Category:    item.Category,
			Enabled:     enabled,
			IsSecurity:  item.IsSecurity,
		})
	}

	return result, nil
}

// UpdateNotificationPreference updates a user preference for a non-security notification key.
func (s *Service) UpdateNotificationPreference(ctx context.Context, userID, key string, enabled bool) error {
	key = strings.TrimSpace(key)
	if IsSecurityKey(key) && !enabled {
		return ErrSecurityNotificationCannotBeDisabled
	}

	validKeys := map[string]bool{
		PrefKeyRequestStatus:   true,
		PrefKeyWorkspaceChat:   true,
		PrefKeyInvoiceCreated:  true,
		PrefKeyPaymentReviewed: true,
		PrefKeyFeedback:        true,
		PrefKeyAuthInvite:      true,
		PrefKeyPasswordReset:   true,
	}

	if !validKeys[key] {
		return ErrInvalidNotificationKey
	}

	return s.repo.SetNotificationPref(ctx, userID, key, enabled)
}
