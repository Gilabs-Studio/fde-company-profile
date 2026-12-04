package core

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/argon2"
)

var (
	ErrInvalidHash         = errors.New("the encoded hash is not in the correct format")
	ErrIncompatibleVersion = errors.New("incompatible version of argon2")
	ErrServerBusy          = errors.New("SERVER_BUSY")
)

type argon2Params struct {
	memory      uint32
	iterations  uint32
	parallelism uint8
	saltLength  uint32
	keyLength   uint32
}

// PasswordHasherConfig configures Argon2id cost and bounded concurrency backpressure.
type PasswordHasherConfig struct {
	MemoryKB       uint32
	Iterations     uint32
	Parallelism    uint8
	MaxConcurrency int
	WaitTimeout    time.Duration
}

var (
	hasherMu          sync.RWMutex
	defaultParams     = &argon2Params{memory: 64 * 1024, iterations: 1, parallelism: 2, saltLength: 16, keyLength: 32}
	hashSemaphore     = make(chan struct{}, 2)
	hashWaitTimeout   = 5 * time.Second
)

// ConfigurePasswordHasher applies runtime Argon2id parameters and concurrency limits.
func ConfigurePasswordHasher(cfg PasswordHasherConfig) {
	hasherMu.Lock()
	defer hasherMu.Unlock()

	mem := cfg.MemoryKB
	if mem < 8*1024 {
		mem = 64 * 1024
	}
	iter := cfg.Iterations
	if iter < 1 {
		iter = 1
	}
	par := cfg.Parallelism
	if par < 1 {
		par = 2
	}
	maxConc := cfg.MaxConcurrency
	if maxConc < 1 {
		maxConc = 2
	}
	wait := cfg.WaitTimeout
	if wait <= 0 {
		wait = 5 * time.Second
	}

	defaultParams = &argon2Params{
		memory:      mem,
		iterations:  iter,
		parallelism: par,
		saltLength:  16,
		keyLength:   32,
	}
	hashSemaphore = make(chan struct{}, maxConc)
	hashWaitTimeout = wait
}

func currentHasherConfig() (*argon2Params, chan struct{}, time.Duration) {
	hasherMu.RLock()
	p := defaultParams
	sem := hashSemaphore
	wait := hashWaitTimeout
	hasherMu.RUnlock()
	return p, sem, wait
}

func acquireHashSlot(ctx context.Context, sem chan struct{}, wait time.Duration) (func(), error) {
	if ctx == nil {
		ctx = context.Background()
	}
	waitCtx, cancel := context.WithTimeout(ctx, wait)
	defer cancel()

	select {
	case sem <- struct{}{}:
		return func() { <-sem }, nil
	case <-waitCtx.Done():
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		return nil, ErrServerBusy
	}
}

// HashPassword hashes a password string using Argon2id with bounded concurrency.
func HashPassword(password string) (string, error) {
	return HashPasswordContext(context.Background(), password)
}

// HashPasswordContext hashes a password string while honoring context cancellation and concurrency backpressure.
func HashPasswordContext(ctx context.Context, password string) (string, error) {
	params, sem, wait := currentHasherConfig()
	release, err := acquireHashSlot(ctx, sem, wait)
	if err != nil {
		return "", err
	}
	defer release()

	salt := make([]byte, params.saltLength)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("generating salt: %w", err)
	}

	hash := argon2.IDKey(
		[]byte(password),
		salt,
		params.iterations,
		params.memory,
		params.parallelism,
		params.keyLength,
	)

	b64Salt := base64.RawStdEncoding.EncodeToString(salt)
	b64Hash := base64.RawStdEncoding.EncodeToString(hash)

	encoded := fmt.Sprintf(
		"$argon2id$v=%d$m=%d,t=%d,p=%d$%s$%s",
		argon2.Version,
		params.memory,
		params.iterations,
		params.parallelism,
		b64Salt,
		b64Hash,
	)

	return encoded, nil
}

// VerifyPassword verifies whether the given plain password matches the encoded Argon2id hash.
func VerifyPassword(password, encodedHash string) (bool, error) {
	return VerifyPasswordContext(context.Background(), password, encodedHash)
}

// VerifyPasswordContext verifies a password against an Argon2id hash with bounded concurrency backpressure.
func VerifyPasswordContext(ctx context.Context, password, encodedHash string) (bool, error) {
	vals := strings.Split(encodedHash, "$")
	if len(vals) != 6 {
		return false, ErrInvalidHash
	}

	if vals[1] != "argon2id" {
		return false, ErrInvalidHash
	}

	var version int
	if _, err := fmt.Sscanf(vals[2], "v=%d", &version); err != nil {
		return false, err
	}
	if version != argon2.Version {
		return false, ErrIncompatibleVersion
	}

	p := &argon2Params{}
	if _, err := fmt.Sscanf(vals[3], "m=%d,t=%d,p=%d", &p.memory, &p.iterations, &p.parallelism); err != nil {
		return false, err
	}

	salt, err := base64.RawStdEncoding.Strict().DecodeString(vals[4])
	if err != nil {
		return false, err
	}

	expectedHash, err := base64.RawStdEncoding.Strict().DecodeString(vals[5])
	if err != nil {
		return false, err
	}
	p.keyLength = uint32(len(expectedHash))

	_, sem, wait := currentHasherConfig()
	release, err := acquireHashSlot(ctx, sem, wait)
	if err != nil {
		return false, err
	}
	defer release()

	calculatedHash := argon2.IDKey(
		[]byte(password),
		salt,
		p.iterations,
		p.memory,
		p.parallelism,
		p.keyLength,
	)

	if subtle.ConstantTimeCompare(expectedHash, calculatedHash) == 1 {
		return true, nil
	}
	return false, nil
}
