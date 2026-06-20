'use client';

import { demoProfile, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type { ClinicalSession } from '@repo/database/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const useCreateClinicalSession = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: Partial<ClinicalSession>): Promise<ClinicalSession> => {
            const now = new Date().toISOString();

            return {
              id: `demo-clinical-session-${Date.now()}`,
              profileId: demoProfile.id,
              doctorId: null,
              appointmentId: null,
              linkedDocumentId: null,
              title: input.title ?? 'Demo clinical session',
              specialty: input.specialty ?? 'GENERAL',
              status: input.status ?? 'NEEDS_REVIEW',
              reasonForVisit: input.reasonForVisit ?? '',
              vitals: input.vitals ?? null,
              structuredInputs: input.structuredInputs ?? null,
              assessment: input.assessment ?? '',
              treatmentPlan: input.treatmentPlan ?? '',
              prescriptionNotes: input.prescriptionNotes ?? '',
              followUpInstructions: input.followUpInstructions ?? '',
              followUpDate: input.followUpDate ?? null,
              signedAt: input.signedAt ?? null,
              createdAt: now,
              updatedAt: now,
              deletedAt: null
            } satisfies ClinicalSession;
          },
          onSuccess: (session: ClinicalSession) => {
            queryClient.setQueryData<ClinicalSession[]>(['demo', 'clinicalSessions'], (currentSessions = []) => [
              session,
              ...currentSessions
            ]);
            toast.success('Demo clinical session saved');
          }
        }
      : (orpc.clinicalSession.create.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.clinicalSession.getAll.queryOptions({ input: {} }));
            toast.success('Clinical session saved');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};
