package backlog_test

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/modules/backlog"
	"github.com/google/uuid"
)

func TestUpdateRequest_OptimisticLockConflict(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)

	created, err := env.svc.CreateRequest(ctx, orgID, userID, "Pemilik", backlog.CreateRequestInput{
		Title:       "Project Optimistic Lock",
		Description: "Verifikasi versi atomik agar update usang ditolak.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityNormal,
	})
	if err != nil {
		t.Fatalf("CreateRequest failed: %v", err)
	}

	reqA, err := env.svc.GetRequest(ctx, orgID, created.ID)
	if err != nil {
		t.Fatalf("GetRequest A failed: %v", err)
	}
	reqB, err := env.svc.GetRequest(ctx, orgID, created.ID)
	if err != nil {
		t.Fatalf("GetRequest B failed: %v", err)
	}

	reqA.Title = "Updated Version 2"
	reqA.Version++
	reqA.UpdatedAt = time.Now().UTC()
	if err := env.repo.UpdateRequest(ctx, nil, reqA); err != nil {
		t.Fatalf("first UpdateRequest failed: %v", err)
	}

	// Second caller holding stale version=1 tries saving version=2 -> must get ErrVersionConflict
	reqB.Title = "Stale Overwrite Attempt"
	reqB.Version++
	reqB.UpdatedAt = time.Now().UTC()
	err = env.repo.UpdateRequest(ctx, nil, reqB)
	if !errors.Is(err, backlog.ErrVersionConflict) {
		t.Fatalf("expected ErrVersionConflict for stale update, got: %v", err)
	}
}

func TestConcurrentApproveConsultationBrief_SingleProjectCreated(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)
	consultID := uuid.NewString()
	now := time.Now().UTC()

	c := backlog.Consultation{
		ID:                      consultID,
		OrgID:                   orgID,
		ConsultationNumber:      1,
		RequestedBy:             userID,
		RequestedByName:         "Budi",
		PreferredMode:           backlog.ConsultationModeWritten,
		BusinessProblem:         "Perlu sistem pencatatan inventori terpadu.",
		DesiredOutcome:          "Laporan stok real-time.",
		Status:                  backlog.ConsultationStatusBriefReady,
		BriefTitle:              "Portal Inventori Terpadu",
		BriefSummary:            "Ringkasan spesifikasi sistem inventori multi-cabang.",
		AcceptanceCriteria:      "Seluruh mutasi stok tercatat dengan audit trail.",
		PreliminaryEstimate:     "2 Minggu",
		HandledByName:           "Dimas",
		FormSchemaVersion:       "v1",
		CurrentStep:             "L",
		DiscoveryAnswersJSON:    "{}",
		ClarificationRoundsJSON: "[]",
		ProposedRoadmapJSON:     "[]",
		CreatedAt:               now,
		UpdatedAt:               now,
	}

	if err := env.repo.CreateConsultation(ctx, nil, &c); err != nil {
		t.Fatalf("CreateConsultation failed: %v", err)
	}

	const workers = 5
	start := make(chan struct{})
	var wg sync.WaitGroup
	results := make([]*backlog.ApproveBriefResult, workers)
	errs := make([]error, workers)

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			<-start
			results[idx], errs[idx] = env.svc.ApproveConsultationBrief(ctx, orgID, consultID, userID, fmt.Sprintf("Budi-%d", idx))
		}(i)
	}
	close(start)
	wg.Wait()

	var okCount, stateErrCount int
	for _, e := range errs {
		if e == nil {
			okCount++
		} else if errors.Is(e, backlog.ErrConsultationInvalidState) {
			stateErrCount++
		} else {
			t.Fatalf("unexpected ApproveConsultationBrief error: %v", e)
		}
	}
	if okCount != 1 || stateErrCount != workers-1 {
		t.Fatalf("expected 1 success and %d ErrConsultationInvalidState, got ok=%d stateErr=%d errs=%v", workers-1, okCount, stateErrCount, errs)
	}

	var reqCount int64
	if err := env.db.Model(&backlog.Request{}).Where("org_id = ? AND consultation_id = ?", orgID, consultID).Count(&reqCount).Error; err != nil {
		t.Fatalf("count converted requests failed: %v", err)
	}
	if reqCount != 1 {
		t.Fatalf("expected exactly 1 converted bl_requests row, got %d", reqCount)
	}
}
