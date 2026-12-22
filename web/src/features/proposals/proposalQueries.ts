import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCurrentUserId } from '../auth/authService';
import { invalidatePlaceData } from '../places/placeDataInvalidation';
import type { PhotoUploadProgress } from '../places/placeService';
import { QUERY_KEYS } from '../places/queryKeys';
import type { PhotoRef, PlaceInput } from '../places/types';
import { getProposal, listMyProposals, listPendingProposals } from './proposalRepository';
import {
  runProposalDecision,
  submitDeleteProposal,
  submitEditProposal,
  type ProposalDecision,
  type SubmitProposalResult,
} from './proposalService';

/** Đề xuất đang chờ của mọi người (hàng chờ duyệt; chỉ bật cho manager/admin). */
export function usePendingProposals(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.pendingProposals,
    queryFn: listPendingProposals,
    enabled: options?.enabled ?? true,
  });
}

/** Mọi đề xuất của người đang đăng nhập, mới nhất trước. */
export function useMyProposals(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.myProposals,
    queryFn: async () => listMyProposals(await getCurrentUserId()),
    enabled: options?.enabled ?? true,
  });
}

/** Một đề xuất kèm nội dung. */
export function useProposal(id: string) {
  return useQuery({ queryKey: QUERY_KEYS.proposal(id), queryFn: () => getProposal(id) });
}

/** Biến của `useSubmitEditProposal`. */
export interface SubmitEditProposalVariables {
  placeId: string;
  input: PlaceInput;
  newPhotos: File[];
  removedPhotos: PhotoRef[];
  note: string | null;
  onProgress?: PhotoUploadProgress;
}

/** Gửi đề xuất sửa; thành công thì làm mới đề xuất và nhật ký (P15 PLAN-SELFHOST-2C.md). */
export function useSubmitEditProposal() {
  const queryClient = useQueryClient();
  return useMutation<SubmitProposalResult, unknown, SubmitEditProposalVariables>({
    mutationFn: ({ placeId, input, newPhotos, removedPhotos, note, onProgress }) =>
      submitEditProposal(placeId, input, newPhotos, removedPhotos, note, onProgress),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.proposals });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auditLog });
    },
  });
}

/** Biến của `useSubmitDeleteProposal`. */
export interface SubmitDeleteProposalVariables {
  placeId: string;
  note: string | null;
}

/** Gửi đề xuất xoá; thành công thì làm mới đề xuất và nhật ký (P15 PLAN-SELFHOST-2C.md). */
export function useSubmitDeleteProposal() {
  const queryClient = useQueryClient();
  return useMutation<string, unknown, SubmitDeleteProposalVariables>({
    mutationFn: ({ placeId, note }) => submitDeleteProposal(placeId, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.proposals });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auditLog });
    },
  });
}

/** Biến của `useProposalDecision`. */
export interface ProposalDecisionVariables {
  proposalId: string;
  decision: ProposalDecision;
}

/** Duyệt, từ chối hoặc rút một đề xuất; thành công thì làm mới dữ liệu quán (`invalidatePlaceData`). */
export function useProposalDecision() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, ProposalDecisionVariables>({
    mutationFn: ({ proposalId, decision }) => runProposalDecision(proposalId, decision),
    onSuccess: () => invalidatePlaceData(queryClient),
  });
}
