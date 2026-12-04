package httpx

// Error code constants conforming to UPPER_SNAKE conventions.
const (
	ErrCodeInternal         = "INTERNAL_ERROR"
	ErrCodeBadRequest       = "BAD_REQUEST"
	ErrCodeNotFound         = "NOT_FOUND"
	ErrCodeUnauthorized     = "UNAUTHORIZED"
	ErrCodeForbidden        = "FORBIDDEN"
	ErrCodeValidationFailed = "VALIDATION_FAILED"
	ErrCodeConflict         = "CONFLICT"
	ErrCodeRateLimited         = "RATE_LIMITED"
	ErrCodePayloadTooLarge     = "PAYLOAD_TOO_LARGE"
	ErrCodeServiceUnavailable  = "SERVICE_UNAVAILABLE"
	ErrCodeIdempotencyConflict = "IDEMPOTENCY_IN_PROGRESS"
	ErrCodeOrgSuspended        = "AUTH_ORG_SUSPENDED"
	ErrCodeSlotFull            = "BACKLOG_SLOT_FULL"
)
