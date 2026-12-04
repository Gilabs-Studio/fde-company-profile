package resilience

import (
	"math"
	"strings"
	"sync"
	"time"
)

var (
	jakartaOnce sync.Once
	jakartaLoc  *time.Location
)

// JakartaLocation returns the cached Asia/Jakarta time.Location (falling back to fixed UTC+7).
func JakartaLocation() *time.Location {
	jakartaOnce.Do(func() {
		loc, err := time.LoadLocation("Asia/Jakarta")
		if err != nil {
			loc = time.FixedZone("WIB", 7*3600)
		}
		jakartaLoc = loc
	})
	return jakartaLoc
}

// CheckedAddInt64 adds two int64 values and reports false if signed overflow or underflow occurs.
func CheckedAddInt64(a, b int64) (int64, bool) {
	if b > 0 && a > math.MaxInt64-b {
		return 0, false
	}
	if b < 0 && a < math.MinInt64-b {
		return 0, false
	}
	return a + b, true
}

// CheckedMulInt64 multiplies two int64 values and reports false if signed overflow or underflow occurs.
func CheckedMulInt64(a, b int64) (int64, bool) {
	if a == 0 || b == 0 {
		return 0, true
	}
	res := a * b
	if a == -1 && b == math.MinInt64 {
		return 0, false
	}
	if b == -1 && a == math.MinInt64 {
		return 0, false
	}
	if res/b != a {
		return 0, false
	}
	return res, true
}

// EscapeLikePattern escapes SQL LIKE wildcards (\, %, _) using backslash as the escape character.
func EscapeLikePattern(s string) string {
	r := strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)
	return r.Replace(s)
}
