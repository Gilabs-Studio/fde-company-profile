package core

import (
	"context"
	"sync"
)

// MaintenanceInvoiceItem describes one line item on an invoice issued for a maintenance quote.
type MaintenanceInvoiceItem struct {
	Description string
	Qty         int
	UnitPrice   int64
}

// MaintenanceInvoiceResult holds the issued invoice reference and optional hosted payment URL.
type MaintenanceInvoiceResult struct {
	InvoiceID     string
	InvoiceNumber string
	TotalIDR      int64
	Status        string
	PaymentURL    string
}

// MaintenanceInvoiceIssuer creates a sent invoice when a client approves a maintenance quote.
type MaintenanceInvoiceIssuer func(
	ctx context.Context,
	orgID, payerEmail, actorUserID, ip, ua string,
	items []MaintenanceInvoiceItem,
) (*MaintenanceInvoiceResult, error)

// MaintenanceInvoiceChecker returns the current invoice status ("sent", "paid", "void", etc.) for an organization.
type MaintenanceInvoiceChecker func(ctx context.Context, orgID, invoiceID string) (string, error)

// MaintenanceInvoiceBatchChecker returns invoice statuses keyed by invoice ID in a single batch query.
type MaintenanceInvoiceBatchChecker func(ctx context.Context, invoiceIDs []string) (map[string]string, error)

var (
	maintenanceBillingMu           sync.RWMutex
	maintenanceInvoiceIssuer       MaintenanceInvoiceIssuer
	maintenanceInvoiceChecker      MaintenanceInvoiceChecker
	maintenanceInvoiceBatchChecker MaintenanceInvoiceBatchChecker
)

// RegisterMaintenanceBillingHooks registers optional billing module callbacks used by the maintenance module
// without introducing any cross-module imports.
func RegisterMaintenanceBillingHooks(issuer MaintenanceInvoiceIssuer, checker MaintenanceInvoiceChecker) {
	maintenanceBillingMu.Lock()
	defer maintenanceBillingMu.Unlock()
	maintenanceInvoiceIssuer = issuer
	maintenanceInvoiceChecker = checker
}

// RegisterMaintenanceBillingBatchChecker registers an optional batch status lookup callback for maintenance deploy lists.
func RegisterMaintenanceBillingBatchChecker(batchChecker MaintenanceInvoiceBatchChecker) {
	maintenanceBillingMu.Lock()
	defer maintenanceBillingMu.Unlock()
	maintenanceInvoiceBatchChecker = batchChecker
}

// IssueMaintenanceInvoice delegates invoice creation to the registered billing hook, or returns nil when billing is absent.
func IssueMaintenanceInvoice(
	ctx context.Context,
	orgID, payerEmail, actorUserID, ip, ua string,
	items []MaintenanceInvoiceItem,
) (*MaintenanceInvoiceResult, error) {
	maintenanceBillingMu.RLock()
	issuer := maintenanceInvoiceIssuer
	maintenanceBillingMu.RUnlock()
	if issuer == nil {
		return nil, nil
	}
	return issuer(ctx, orgID, payerEmail, actorUserID, ip, ua, items)
}

// CheckMaintenanceInvoiceStatus checks the status of an invoice via the registered billing hook, or returns empty when unavailable.
func CheckMaintenanceInvoiceStatus(ctx context.Context, orgID, invoiceID string) (string, error) {
	if invoiceID == "" {
		return "", nil
	}
	maintenanceBillingMu.RLock()
	checker := maintenanceInvoiceChecker
	maintenanceBillingMu.RUnlock()
	if checker == nil {
		return "", nil
	}
	return checker(ctx, orgID, invoiceID)
}

// CheckMaintenanceInvoiceStatuses fetches statuses for multiple invoice IDs via the registered batch hook.
func CheckMaintenanceInvoiceStatuses(ctx context.Context, invoiceIDs []string) map[string]string {
	out := make(map[string]string)
	if len(invoiceIDs) == 0 {
		return out
	}
	maintenanceBillingMu.RLock()
	batchChecker := maintenanceInvoiceBatchChecker
	maintenanceBillingMu.RUnlock()
	if batchChecker == nil {
		return out
	}
	res, err := batchChecker(ctx, invoiceIDs)
	if err != nil || res == nil {
		return out
	}
	return res
}
