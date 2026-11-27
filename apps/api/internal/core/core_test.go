package core_test

import (
	"context"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/logger"
	"gorm.io/gorm"
)

func setupTestDB(t *testing.T) (*gorm.DB, *core.Service) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping core integration test, postgres unreachable: %v", err)
		return nil, nil
	}

	// Apply core migrations
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}

	l := logger.New("test")
	repo := core.NewRepository(gormDB)
	audit := core.NewAuditRecorder(gormDB, l)
	numbering := core.NewNumberingService(gormDB)
	orgs := core.NewOrgsService(gormDB)
	mailer := core.NewLogMailer(l)
	notifier := core.NewNotifier(mailer, l)
	rateLimiter := core.NewRateLimiter(5, 15*time.Minute, 15*time.Minute)

	svc := core.NewService(repo, audit, numbering, orgs, notifier, rateLimiter)
	return gormDB, svc
}

// TC-SEC-02: Argon2id password hashing
func TestArgon2idPasswordHashing(t *testing.T) {
	password := "SecretP@ssw0rd123"

	hash, err := core.HashPassword(password)
	if err != nil {
		t.Fatalf("HashPassword failed: %v", err)
	}

	// Hash should not equal plain password
	if hash == password {
		t.Errorf("hash should not equal plain password")
	}

	// Verification of correct password
	valid, err := core.VerifyPassword(password, hash)
	if err != nil || !valid {
		t.Errorf("VerifyPassword failed on correct password: %v", err)
	}

	// Verification of incorrect password
	valid, err = core.VerifyPassword("WrongPassword123", hash)
	if err != nil {
		t.Errorf("VerifyPassword unexpected error on wrong password: %v", err)
	}
	if valid {
		t.Errorf("VerifyPassword should return false for incorrect password")
	}
}

// TC-SEC-07: Rate Limiter logic
func TestRateLimiter(t *testing.T) {
	rl := core.NewRateLimiter(5, 500*time.Millisecond, 1*time.Second)
	key := "test_ip_127.0.0.1"

	for i := 0; i < 4; i++ {
		rl.RecordFailure(key)
		locked, _ := rl.IsLocked(key)
		if locked {
			t.Fatalf("should not be locked after %d attempts", i+1)
		}
	}

	// 5th attempt locks it
	rl.RecordFailure(key)
	locked, dur := rl.IsLocked(key)
	if !locked {
		t.Fatalf("expected key to be locked after 5 attempts")
	}
	if dur <= 0 {
		t.Errorf("expected positive lockout duration")
	}

	// Reset via RecordSuccess
	rl.RecordSuccess(key)
	locked, _ = rl.IsLocked(key)
	if locked {
		t.Errorf("expected key to be unlocked after RecordSuccess")
	}
}

// TC-SEC-01: Session token is only stored as SHA-256 hash in DB
func TestSessionTokenHashStoredInDB(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	email := fmt.Sprintf("user_%s@example.com", uuid.New().String()[:8])
	password := "ValidPassword123"

	// 1. Create a staff user to test login
	user, err := svc.CreateStaff(ctx, email, "Test User", password, core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("CreateStaff failed: %v", err)
	}

	// 2. Login
	_, _, _, rawToken, err := svc.Login(ctx, email, password, "127.0.0.1", "test-agent")
	if err != nil {
		t.Fatalf("Login failed: %v", err)
	}

	if rawToken == "" {
		t.Fatalf("expected non-empty rawToken")
	}

	// 3. Inspect database directly
	expectedHash := core.HashToken(rawToken)
	var session core.Session
	err = gormDB.First(&session, "user_id = ? AND token_hash = ?", user.ID, expectedHash).Error
	if err != nil {
		t.Fatalf("failed to find session by expected hash: %v", err)
	}

	// Verify rawToken is nowhere in the session record
	if session.TokenHash != expectedHash {
		t.Errorf("expected stored hash %s, got %s", expectedHash, session.TokenHash)
	}

	// Authenticate using rawToken
	authSession, authUser, _, _, err := svc.AuthenticateToken(ctx, rawToken)
	if err != nil {
		t.Fatalf("AuthenticateToken failed: %v", err)
	}
	if authUser.ID != user.ID || authSession.ID != session.ID {
		t.Errorf("authenticated user or session mismatch")
	}
}

// TC-SEC-04: Tenant Isolation (Org A vs Org B)
func TestCoreTenantIsolation(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()

	inviter, err := svc.CreateStaff(ctx, fmt.Sprintf("inviter_%s@example.com", uuid.New().String()[:8]), "Inviter Staff", "ValidPass12345", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("failed to create inviter: %v", err)
	}

	// 1. Create Org A and Org B
	orgA, err := svc.CreateOrg(ctx, inviter.ID, "Tenant Alpha", fmt.Sprintf("alpha-%s", uuid.New().String()[:6]), 1, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("failed to create Org A: %v", err)
	}
	orgB, err := svc.CreateOrg(ctx, inviter.ID, "Tenant Beta", fmt.Sprintf("beta-%s", uuid.New().String()[:6]), 1, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("failed to create Org B: %v", err)
	}

	// 2. Invite member to Org A
	inviteA, err := svc.InviteTeamMember(ctx, orgA.ID, inviter.ID, "member_a@alpha.com", core.RoleClientMember, "http://localhost/invite", "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("failed to invite member in Org A: %v", err)
	}

	// 3. Org B attempts to delete inviteA -> MUST return gorm.ErrRecordNotFound (404)
	err = svc.DeleteInvite(ctx, orgB.ID, "user_b", inviteA.ID, "127.0.0.1", "agent")
	if err == nil {
		t.Errorf("expected ErrRecordNotFound when Org B deletes Org A invite, but got nil")
	}

	// 4. Org A deletes inviteA -> MUST succeed
	err = svc.DeleteInvite(ctx, orgA.ID, "user_a", inviteA.ID, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("Org A should successfully delete its own invite: %v", err)
	}
}

// TC-SEC-09: Last client_owner protection
func TestLastOwnerProtection(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	inviter, err := svc.CreateStaff(ctx, fmt.Sprintf("inviter_owner_%s@example.com", uuid.New().String()[:8]), "Inviter Staff", "ValidPass12345", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("create staff: %v", err)
	}

	org, err := svc.CreateOrg(ctx, inviter.ID, "Single Owner Org", fmt.Sprintf("owner-%s", uuid.New().String()[:6]), 1, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("create org: %v", err)
	}

	// Invite owner
	invite, err := svc.InviteTeamMember(ctx, org.ID, inviter.ID, fmt.Sprintf("owner_%s@single.com", uuid.New().String()[:6]), core.RoleClientOwner, "http://localhost/invite", "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("invite owner: %v", err)
	}

	// Retrieve invite raw token from hash or simulate accept
	// We can manually add a membership
	userID := uuid.New().String()
	mID := uuid.New().String()
	repo := core.NewRepository(gormDB)

	user := core.User{
		ID:           userID,
		Email:        invite.Email,
		Name:         "The Sole Owner",
		PasswordHash: "dummy",
	}
	_ = repo.CreateUser(ctx, nil, &user)

	membership := core.Membership{
		ID:     mID,
		UserID: userID,
		OrgID:  org.ID,
		Role:   core.RoleClientOwner,
	}
	_ = repo.CreateMembership(ctx, nil, &membership)

	// Attempt 1: Demote the only client_owner to client_member -> MUST fail
	err = svc.UpdateMemberRole(ctx, org.ID, userID, mID, core.RoleClientMember, "127.0.0.1", "agent")
	if err != core.ErrLastOwnerCannotBeDemoted {
		t.Errorf("expected ErrLastOwnerCannotBeDemoted, got: %v", err)
	}

	// Attempt 2: Delete the only client_owner -> MUST fail
	err = svc.DeleteMember(ctx, org.ID, userID, mID, "127.0.0.1", "agent")
	if err != core.ErrLastOwnerCannotBeRemoved {
		t.Errorf("expected ErrLastOwnerCannotBeRemoved, got: %v", err)
	}
}

// TC-SEC-10: Password reset revokes all sessions
func TestPasswordResetRevokesSessions(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	email := fmt.Sprintf("reset_%s@example.com", uuid.New().String()[:6])
	password := "InitialPass12345"

	user, err := svc.CreateStaff(ctx, email, "Reset Target", password, core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("create staff: %v", err)
	}

	// Login to obtain a session
	_, _, _, rawSessionToken, err := svc.Login(ctx, email, password, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("login failed: %v", err)
	}

	// Session is valid
	_, _, _, _, err = svc.AuthenticateToken(ctx, rawSessionToken)
	if err != nil {
		t.Fatalf("pre-reset authentication failed: %v", err)
	}

	// Request password reset
	err = svc.ForgotPassword(ctx, email, "http://localhost/reset", "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("forgot password failed: %v", err)
	}

	// Retrieve password reset token from DB
	var pr core.PasswordReset
	err = gormDB.Order("created_at DESC").First(&pr, "user_id = ?", user.ID).Error
	if err != nil {
		t.Fatalf("failed to query password reset record: %v", err)
	}

	// We create a known token to execute ResetPassword
	knownRawResetToken, _ := core.GenerateRandomToken(32)
	pr.TokenHash = core.HashToken(knownRawResetToken)
	gormDB.Save(&pr)

	// Execute password reset
	newPassword := "BrandNewPassword123"
	err = svc.ResetPassword(ctx, knownRawResetToken, newPassword, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("ResetPassword failed: %v", err)
	}

	// Verify old session was REVOKED
	_, _, _, _, err = svc.AuthenticateToken(ctx, rawSessionToken)
	if err != core.ErrInvalidCredentials {
		t.Errorf("expected old session to be revoked, got error: %v", err)
	}

	// Verify user can log in with new password
	_, _, _, _, err = svc.Login(ctx, email, newPassword, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("login with new password failed: %v", err)
	}
}

// TC-SEC-11: Atomic numbering multi-goroutine concurrency
func TestAtomicNumberingParallel50Goroutines(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	orgID := fmt.Sprintf("org_%s", uuid.New().String()[:8])
	key := "INV-2026"

	concurrency := 50
	var wg sync.WaitGroup
	numbersChan := make(chan int64, concurrency)
	errorsChan := make(chan error, concurrency)

	for i := 0; i < concurrency; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			val, err := svc.Numbering().Next(ctx, nil, key, orgID)
			if err != nil {
				errorsChan <- err
				return
			}
			numbersChan <- val
		}()
	}

	wg.Wait()
	close(numbersChan)
	close(errorsChan)

	for err := range errorsChan {
		t.Fatalf("concurrent numbering returned error: %v", err)
	}

	seen := make(map[int64]bool)
	for num := range numbersChan {
		if seen[num] {
			t.Fatalf("duplicate sequence number detected: %d", num)
		}
		seen[num] = true
	}

	if len(seen) != concurrency {
		t.Errorf("expected %d unique sequence numbers, got %d", concurrency, len(seen))
	}
}

// TC-MOD-01: Orgs service for modules
func TestOrgsServiceForModules(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	org, err := svc.CreateOrg(ctx, "system", "Capacity Org", fmt.Sprintf("cap-%s", uuid.New().String()[:6]), 2, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("failed to create org: %v", err)
	}

	// 1. GetActiveSlotLimit
	limit, err := svc.Orgs().GetActiveSlotLimit(ctx, org.ID)
	if err != nil || limit != 2 {
		t.Errorf("expected active slot limit 2, got %d (err: %v)", limit, err)
	}

	// 2. SetActiveSlotLimit
	err = svc.Orgs().SetActiveSlotLimit(ctx, nil, org.ID, 4)
	if err != nil {
		t.Errorf("failed to update slot limit: %v", err)
	}
	limit, _ = svc.Orgs().GetActiveSlotLimit(ctx, org.ID)
	if limit != 4 {
		t.Errorf("expected active slot limit 4, got %d", limit)
	}

	// 3. LockOrgForUpdate within transaction
	tx := gormDB.Begin()
	defer tx.Rollback()

	lockedOrg, err := svc.Orgs().LockOrgForUpdate(ctx, tx, org.ID)
	if err != nil {
		t.Fatalf("LockOrgForUpdate failed: %v", err)
	}
	if lockedOrg.ID != org.ID {
		t.Errorf("locked org id mismatch")
	}
}

// TC-CLI-01: Idempotent create-staff CLI
func TestCreateStaffCLIIdempotent(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	email := fmt.Sprintf("staff_%s@gilabs.id", uuid.New().String()[:6])
	password := "StaffSecretPassword123"

	// 1. First creation
	staff1, err := svc.CreateStaff(ctx, email, "Staff User A", password, core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("first CreateStaff call failed: %v", err)
	}
	if staff1.Email != email || staff1.StaffRole != core.StaffRoleAdmin {
		t.Errorf("staff attributes mismatch")
	}

	// 2. Second creation (idempotent update)
	staff2, err := svc.CreateStaff(ctx, email, "Staff User A Updated", password, core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("second CreateStaff call should be idempotent, failed with: %v", err)
	}
	if staff2.ID != staff1.ID {
		t.Errorf("idempotent call should update same user ID, got %s vs %s", staff2.ID, staff1.ID)
	}
	if staff2.StaffRole != core.StaffRoleEngineer || staff2.Name != "Staff User A Updated" {
		t.Errorf("updated attributes not reflected: %+v", staff2)
	}
}

// TC-SEC-08: Suspended organization rejects auth with AUTH_ORG_SUSPENDED
func TestOrgSuspendedRejectsAuth(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	admin, _ := svc.CreateStaff(ctx, fmt.Sprintf("admin_%s@gilabs.id", uuid.New().String()[:6]), "Admin", "AdminPass12345", core.StaffRoleAdmin)

	// Create suspended org
	org, err := svc.CreateOrg(ctx, admin.ID, "Suspended Corp", fmt.Sprintf("susp-%s", uuid.New().String()[:6]), 1, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("create org failed: %v", err)
	}
	suspStatus := core.OrgStatusSuspended
	_, err = svc.UpdateOrg(ctx, admin.ID, org.ID, nil, &suspStatus, nil, "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("update org to suspended failed: %v", err)
	}

	// Create user with membership in suspended org
	clientEmail := fmt.Sprintf("client_%s@suspended.com", uuid.New().String()[:6])
	clientPassword := "ClientPass12345"
	hash, _ := core.HashPassword(clientPassword)
	clientUser := core.User{
		ID:           uuid.New().String(),
		Email:        clientEmail,
		Name:         "Client User",
		PasswordHash: hash,
	}
	repo := core.NewRepository(gormDB)
	_ = repo.CreateUser(ctx, nil, &clientUser)
	_ = repo.CreateMembership(ctx, nil, &core.Membership{
		ID:     uuid.New().String(),
		UserID: clientUser.ID,
		OrgID:  org.ID,
		Role:   core.RoleClientOwner,
	})

	// Login attempt -> MUST return ErrOrgSuspended
	_, _, _, _, err = svc.Login(ctx, clientEmail, clientPassword, "127.0.0.1", "agent")
	if err != core.ErrOrgSuspended {
		t.Errorf("expected ErrOrgSuspended for suspended org member, got: %v", err)
	}
}

// TC-SEC-03: Password minimum 10 characters policy
func TestPasswordTooShortRejected(t *testing.T) {
	_, svc := setupTestDB(t)
	if svc == nil {
		return
	}

	ctx := context.Background()
	_, err := svc.CreateStaff(ctx, "short@gilabs.id", "Short Pass", "short9", core.StaffRoleAdmin)
	if err != core.ErrPasswordTooShort {
		t.Errorf("expected ErrPasswordTooShort for <10 chars, got: %v", err)
	}
}

func TestRegisterCreatesOrgAndSession(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	email := fmt.Sprintf("signup_%s@example.com", uuid.New().String()[:6])

	user, org, role, rawToken, err := svc.Register(ctx, "", "", email, "StrongPass123!", "0812-3456-7890", "127.0.0.1", "agent")
	if err != nil {
		t.Fatalf("Register failed: %v", err)
	}
	if user.Email != email || role != core.RoleClientOwner {
		t.Errorf("unexpected user/role: %+v / %s", user, role)
	}
	if user.Whatsapp != "+6281234567890" {
		t.Errorf("expected normalized whatsapp +6281234567890, got %q", user.Whatsapp)
	}
	if user.Name == "" || org == nil || org.Name == "" {
		t.Errorf("expected derived user and org names, got user=%+v org=%+v", user, org)
	}

	// Authenticate with returned session token
	_, authUser, authOrg, authRole, err := svc.AuthenticateToken(ctx, rawToken)
	if err != nil {
		t.Fatalf("AuthenticateToken after Register failed: %v", err)
	}
	if authUser.ID != user.ID || authOrg.ID != org.ID || authRole != core.RoleClientOwner {
		t.Errorf("authenticated context mismatch")
	}
	if authUser.Whatsapp != "+6281234567890" {
		t.Errorf("expected persisted whatsapp +6281234567890, got %q", authUser.Whatsapp)
	}

	// LoginWithContact updates WhatsApp when provided
	loggedUser, _, _, _, loginErr := svc.LoginWithContact(ctx, email, "StrongPass123!", "0813 9988 7766", "127.0.0.1", "agent")
	if loginErr != nil {
		t.Fatalf("LoginWithContact failed: %v", loginErr)
	}
	if loggedUser.Whatsapp != "+6281399887766" {
		t.Errorf("expected updated whatsapp +6281399887766, got %q", loggedUser.Whatsapp)
	}

	// UpdateProfile updates name & WhatsApp
	updatedUser, profErr := svc.UpdateProfile(ctx, user.ID, "Budi Santoso", "+6281122334455", "127.0.0.1", "agent")
	if profErr != nil {
		t.Fatalf("UpdateProfile failed: %v", profErr)
	}
	if updatedUser.Name != "Budi Santoso" || updatedUser.Whatsapp != "+6281122334455" {
		t.Errorf("unexpected updated profile: %+v", updatedUser)
	}

	// Invalid WhatsApp rejected
	if _, normErr := core.NormalizeWhatsApp("abc-123"); normErr != core.ErrInvalidWhatsApp {
		t.Errorf("expected ErrInvalidWhatsApp, got %v", normErr)
	}

	// Duplicate email -> ErrUserAlreadyExists
	_, _, _, _, dupErr := svc.Register(ctx, "Budi 2", "PT Lain", email, "StrongPass123!", "081234567890", "127.0.0.1", "agent")
	if dupErr != core.ErrUserAlreadyExists {
		t.Errorf("expected ErrUserAlreadyExists, got %v", dupErr)
	}
}

func TestSyncDevUserAllowsShortDevPassword(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	staffEmail := fmt.Sprintf("devadmin_%s@example.com", uuid.New().String()[:6])
	staffUser, err := svc.SyncDevUser(ctx, core.DevUserSeed{
		Email:    staffEmail,
		Name:     "Dev Admin",
		Password: "admin123",
		Role:     core.StaffRoleAdmin,
	})
	if err != nil {
		t.Fatalf("SyncDevUser staff failed: %v", err)
	}
	if staffUser == nil || staffUser.StaffRole != core.StaffRoleAdmin {
		t.Fatalf("expected staff_admin user, got: %+v", staffUser)
	}

	loggedInUser, _, _, rawToken, err := svc.Login(ctx, staffEmail, "admin123", "127.0.0.1", "agent")
	if err != nil || loggedInUser == nil || rawToken == "" {
		t.Fatalf("Login after SyncDevUser failed: err=%v user=%+v", err, loggedInUser)
	}

	clientEmail := fmt.Sprintf("devowner_%s@example.com", uuid.New().String()[:6])
	clientUser, err := svc.SyncDevUser(ctx, core.DevUserSeed{
		Email:    clientEmail,
		Name:     "Dev Owner",
		Password: "admin123",
		Role:     core.RoleClientOwner,
	})
	if err != nil {
		t.Fatalf("SyncDevUser client failed: %v", err)
	}
	if clientUser == nil || clientUser.Email != clientEmail {
		t.Fatalf("expected client owner user, got: %+v", clientUser)
	}
}

func TestEventHubOrgAndStaffIsolation(t *testing.T) {
	hub := core.NewEventHub()
	orgACh := hub.SubscribeOrg("org-a")
	defer hub.UnsubscribeOrg("org-a", orgACh)
	orgBCh := hub.SubscribeOrg("org-b")
	defer hub.UnsubscribeOrg("org-b", orgBCh)
	staffCh := hub.SubscribeStaff()
	defer hub.UnsubscribeStaff(staffCh)

	hub.PublishOrgAndStaff("org-a", "request.updated", map[string]any{
		"request_id": "req-1",
		"status":     "in_review",
	})

	select {
	case evt := <-orgACh:
		if evt.Type != "request.updated" || evt.OrgID != "org-a" {
			t.Fatalf("unexpected org-a event: %+v", evt)
		}
	case <-time.After(time.Second):
		t.Fatal("timed out waiting for org-a event")
	}

	select {
	case evt := <-staffCh:
		if evt.Type != "request.updated" || evt.OrgID != "org-a" {
			t.Fatalf("unexpected staff event: %+v", evt)
		}
	case <-time.After(time.Second):
		t.Fatal("timed out waiting for staff event")
	}

	select {
	case leak := <-orgBCh:
		t.Fatalf("org-b should not receive org-a event, got %+v", leak)
	case <-time.After(50 * time.Millisecond):
	}
}

