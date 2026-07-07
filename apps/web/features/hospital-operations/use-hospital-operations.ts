'use client';

import { useCurrentMember } from '../member/use-current-member';
import { demoProfile, demoUser, isDemoSessionActive } from '@/lib/demo-auth';
import { orpc } from '@/lib/orpc';
import type {
  ErpSyncEvent,
  HospitalAdmission,
  HospitalInvoice,
  InsuranceClaim,
  PurchaseRequest
} from '@repo/database/schema';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const readRoles = ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'FINANCE', 'STOCK_MANAGER', 'TECHNICIAN'];

const useCanReadHospitalOperations = () => {
  const currentMemberQuery = useCurrentMember();
  const canRead =
    !!currentMemberQuery.data?.clinicRole && readRoles.includes(currentMemberQuery.data.clinicRole);

  return {
    canRead,
    isMemberLoading: currentMemberQuery.isFetching
  };
};

type AdmissionCreateInput = Omit<
  HospitalAdmission,
  'id' | 'profileId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
type AdmissionUpdateInput = Partial<AdmissionCreateInput> & { id: string };

type InvoiceCreateInput = Omit<
  HospitalInvoice,
  'id' | 'profileId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
type InvoiceUpdateInput = Partial<InvoiceCreateInput> & { id: string };

type ClaimCreateInput = Omit<
  InsuranceClaim,
  'id' | 'profileId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
type ClaimUpdateInput = Partial<ClaimCreateInput> & { id: string };

type SyncEventCreateInput = Omit<
  ErpSyncEvent,
  'id' | 'profileId' | 'createdBy' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
type SyncEventUpdateInput = Partial<SyncEventCreateInput> & { id: string };

type PurchaseRequestCreateInput = Omit<
  PurchaseRequest,
  'id' | 'profileId' | 'requestedBy' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
type PurchaseRequestUpdateInput = Partial<PurchaseRequestCreateInput> & { id: string };

const now = () => new Date().toISOString();

const prepend = <T,>(items: T[] | undefined, item: T) => (items ? [item, ...items] : [item]);

export const useHospitalAdmissions = () => {
  const { canRead, isMemberLoading } = useCanReadHospitalOperations();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'hospitalOperations', 'admissions'],
          queryFn: async () => []
        }
      : orpc.hospitalOperations.getAdmissions.queryOptions({
          input: {},
          enabled: canRead && !isMemberLoading
        })
  );
};

export const useHospitalInvoices = () => {
  const { canRead, isMemberLoading } = useCanReadHospitalOperations();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'hospitalOperations', 'invoices'],
          queryFn: async () => []
        }
      : orpc.hospitalOperations.getInvoices.queryOptions({
          input: {},
          enabled: canRead && !isMemberLoading
        })
  );
};

export const useInsuranceClaims = () => {
  const { canRead, isMemberLoading } = useCanReadHospitalOperations();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'hospitalOperations', 'claims'],
          queryFn: async () => []
        }
      : orpc.hospitalOperations.getClaims.queryOptions({
          input: {},
          enabled: canRead && !isMemberLoading
        })
  );
};

export const useErpSyncEvents = () => {
  const { canRead, isMemberLoading } = useCanReadHospitalOperations();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'hospitalOperations', 'erpSyncEvents'],
          queryFn: async () => []
        }
      : orpc.hospitalOperations.getSyncEvents.queryOptions({
          input: {},
          enabled: canRead && !isMemberLoading
        })
  );
};

export const usePurchaseRequests = () => {
  const { canRead, isMemberLoading } = useCanReadHospitalOperations();
  const isDemo = isDemoSessionActive();

  return useQuery(
    isDemo
      ? {
          queryKey: ['demo', 'hospitalOperations', 'purchaseRequests'],
          queryFn: async () => []
        }
      : orpc.hospitalOperations.getPurchaseRequests.queryOptions({
          input: {},
          enabled: canRead && !isMemberLoading
        })
  );
};

export const useCreateHospitalAdmission = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: AdmissionCreateInput) => input,
          onSuccess: (input: AdmissionCreateInput) => {
            const timestamp = now();
            const admission: HospitalAdmission = {
              ...input,
              id: `demo-admission-${Date.now()}`,
              profileId: demoProfile.id,
              createdBy: demoUser.id,
              createdAt: timestamp,
              updatedAt: timestamp,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'hospitalOperations', 'admissions'], (items: HospitalAdmission[] | undefined) =>
              prepend(items, admission)
            );
            toast.success('Demo admission created');
          }
        }
      : (orpc.hospitalOperations.createAdmission.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getAdmissions.queryOptions({ input: {} }));
            toast.success('Admission created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useUpdateHospitalAdmission = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: AdmissionUpdateInput) => input,
          onSuccess: (input: AdmissionUpdateInput) => {
            const timestamp = now();

            queryClient.setQueryData(['demo', 'hospitalOperations', 'admissions'], (items: HospitalAdmission[] | undefined) =>
              items?.map((item) => (item.id === input.id ? { ...item, ...input, updatedAt: timestamp } : item)) ?? []
            );
            toast.success('Demo admission updated');
          }
        }
      : (orpc.hospitalOperations.updateAdmission.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getAdmissions.queryOptions({ input: {} }));
            toast.success('Admission updated');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useCreateHospitalInvoice = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: InvoiceCreateInput) => input,
          onSuccess: (input: InvoiceCreateInput) => {
            const timestamp = now();
            const invoice: HospitalInvoice = {
              ...input,
              id: `demo-invoice-${Date.now()}`,
              profileId: demoProfile.id,
              createdBy: demoUser.id,
              createdAt: timestamp,
              updatedAt: timestamp,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'hospitalOperations', 'invoices'], (items: HospitalInvoice[] | undefined) =>
              prepend(items, invoice)
            );
            toast.success('Demo invoice created');
          }
        }
      : (orpc.hospitalOperations.createInvoice.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getInvoices.queryOptions({ input: {} }));
            toast.success('Invoice created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useUpdateHospitalInvoice = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: InvoiceUpdateInput) => input,
          onSuccess: (input: InvoiceUpdateInput) => {
            const timestamp = now();

            queryClient.setQueryData(['demo', 'hospitalOperations', 'invoices'], (items: HospitalInvoice[] | undefined) =>
              items?.map((item) => (item.id === input.id ? { ...item, ...input, updatedAt: timestamp } : item)) ?? []
            );
            toast.success('Demo invoice updated');
          }
        }
      : (orpc.hospitalOperations.updateInvoice.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getInvoices.queryOptions({ input: {} }));
            toast.success('Invoice updated');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useCreateInsuranceClaim = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: ClaimCreateInput) => input,
          onSuccess: (input: ClaimCreateInput) => {
            const timestamp = now();
            const claim: InsuranceClaim = {
              ...input,
              id: `demo-claim-${Date.now()}`,
              profileId: demoProfile.id,
              createdBy: demoUser.id,
              createdAt: timestamp,
              updatedAt: timestamp,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'hospitalOperations', 'claims'], (items: InsuranceClaim[] | undefined) =>
              prepend(items, claim)
            );
            toast.success('Demo claim created');
          }
        }
      : (orpc.hospitalOperations.createClaim.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getClaims.queryOptions({ input: {} }));
            toast.success('Insurance claim created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useUpdateInsuranceClaim = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: ClaimUpdateInput) => input,
          onSuccess: (input: ClaimUpdateInput) => {
            const timestamp = now();

            queryClient.setQueryData(['demo', 'hospitalOperations', 'claims'], (items: InsuranceClaim[] | undefined) =>
              items?.map((item) => (item.id === input.id ? { ...item, ...input, updatedAt: timestamp } : item)) ?? []
            );
            toast.success('Demo claim updated');
          }
        }
      : (orpc.hospitalOperations.updateClaim.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getClaims.queryOptions({ input: {} }));
            toast.success('Insurance claim updated');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useCreateErpSyncEvent = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: SyncEventCreateInput) => input,
          onSuccess: (input: SyncEventCreateInput) => {
            const timestamp = now();
            const event: ErpSyncEvent = {
              ...input,
              id: `demo-sync-event-${Date.now()}`,
              profileId: demoProfile.id,
              createdBy: demoUser.id,
              createdAt: timestamp,
              updatedAt: timestamp,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'hospitalOperations', 'erpSyncEvents'], (items: ErpSyncEvent[] | undefined) =>
              prepend(items, event)
            );
            toast.success('Demo sync event created');
          }
        }
      : (orpc.hospitalOperations.createSyncEvent.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getSyncEvents.queryOptions({ input: {} }));
            toast.success('Sync event created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useUpdateErpSyncEvent = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: SyncEventUpdateInput) => input,
          onSuccess: (input: SyncEventUpdateInput) => {
            const timestamp = now();

            queryClient.setQueryData(['demo', 'hospitalOperations', 'erpSyncEvents'], (items: ErpSyncEvent[] | undefined) =>
              items?.map((item) => (item.id === input.id ? { ...item, ...input, updatedAt: timestamp } : item)) ?? []
            );
            toast.success('Demo sync event updated');
          }
        }
      : (orpc.hospitalOperations.updateSyncEvent.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getSyncEvents.queryOptions({ input: {} }));
            toast.success('Sync event updated');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useCreatePurchaseRequest = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: PurchaseRequestCreateInput) => input,
          onSuccess: (input: PurchaseRequestCreateInput) => {
            const timestamp = now();
            const request: PurchaseRequest = {
              ...input,
              id: `demo-purchase-request-${Date.now()}`,
              profileId: demoProfile.id,
              requestedBy: demoUser.id,
              createdAt: timestamp,
              updatedAt: timestamp,
              deletedAt: null
            };

            queryClient.setQueryData(['demo', 'hospitalOperations', 'purchaseRequests'], (items: PurchaseRequest[] | undefined) =>
              prepend(items, request)
            );
            toast.success('Demo purchase request created');
          }
        }
      : (orpc.hospitalOperations.createPurchaseRequest.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getPurchaseRequests.queryOptions({ input: {} }));
            toast.success('Purchase request created');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};

export const useUpdatePurchaseRequest = () => {
  const queryClient = useQueryClient();
  const isDemo = isDemoSessionActive();

  return useMutation(
    isDemo
      ? {
          mutationFn: async (input: PurchaseRequestUpdateInput) => input,
          onSuccess: (input: PurchaseRequestUpdateInput) => {
            const timestamp = now();

            queryClient.setQueryData(['demo', 'hospitalOperations', 'purchaseRequests'], (items: PurchaseRequest[] | undefined) =>
              items?.map((item) => (item.id === input.id ? { ...item, ...input, updatedAt: timestamp } : item)) ?? []
            );
            toast.success('Demo purchase request updated');
          }
        }
      : (orpc.hospitalOperations.updatePurchaseRequest.mutationOptions({
          onSuccess: () => {
            queryClient.invalidateQueries(orpc.hospitalOperations.getPurchaseRequests.queryOptions({ input: {} }));
            toast.success('Purchase request updated');
          },
          onError: (error) => {
            toast.error(error.message);
          }
        }) as any)
  );
};
