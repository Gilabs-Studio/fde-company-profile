import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { STAFF_ACTIVITY_KEY, staffActivityService } from "../services/staffActivity.service";
import type {
  StaffActivityListParams,
  StaffActivityPeriodInfo,
  StaffActivitySummary,
} from "../types/staffActivity.types";

const EMPTY_PERIOD: StaffActivityPeriodInfo = {
  mode: "this_month",
  from_date: "",
  to_date: "",
  label: "Bulan Ini",
};

const EMPTY_SUMMARY: StaffActivitySummary = {
  total_actions: 0,
  features_shipped: 0,
  estimates_and_reviews: 0,
  consultations_and_changes: 0,
  maintenance_actions: 0,
};

export function useStaffActivity(
  params: StaffActivityListParams = {},
  options?: { enabled?: boolean }
) {
  const query = useQuery({
    queryKey: [...STAFF_ACTIVITY_KEY, params],
    queryFn: () => staffActivityService.list(params),
    enabled: options?.enabled ?? true,
    placeholderData: keepPreviousData,
  });

  return {
    period: query.data?.data?.period ?? EMPTY_PERIOD,
    summary: query.data?.data?.summary ?? EMPTY_SUMMARY,
    developers: query.data?.data?.developers ?? [],
    staffOptions: query.data?.data?.staff_options ?? [],
    items: query.data?.data?.items ?? [],
    meta: query.data?.meta,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
