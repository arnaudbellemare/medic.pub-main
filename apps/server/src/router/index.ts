import { agentRouter } from './agent';
import { appointmentRouter } from './appointment';
import { capabilityRouter } from './capability';
import { clinicalSessionRouter } from './clinical-session';
import { clinicProvisioningRouter } from './clinic-provisioning';
import { clinicContextRouter } from './clinic-context';
import { deviceRouter } from './device';
import { departmentModulesRouter } from './department-modules';
import { diagnosisRouter } from './diagnosis';
import { doctorRouter } from './doctor';
import { documentRouter } from './document';
import { fileRouter } from './file';
import { formRouter } from './form';
import { historyRouter } from './history';
import { hospitalOperationsRouter } from './hospital-operations';
import { invitationRouter } from './invitation';
import { memberRouter } from './member';
import { operationsRouter } from './operations';
import { patientContextRouter } from './patient-context';
import { profileRouter } from './profile';
import { profileDiagnosisRouter } from './profile-diagnosis';
import { reviewItemRouter } from './review-item';
import { searchRouter } from './search';
import { stockRouter } from './stock';
import { userRouter } from './user';
import { wearableRouter } from './wearable';
import { webhooksRouter } from './webhooks';
import { workflowRouter } from './workflow';

export const appRouter = {
  agent: agentRouter,
  capability: capabilityRouter,
  document: documentRouter,
  clinicalSession: clinicalSessionRouter,
  clinicContext: clinicContextRouter,
  clinicProvisioning: clinicProvisioningRouter,
  profile: profileRouter,
  history: historyRouter,
  hospitalOperations: hospitalOperationsRouter,
  doctor: doctorRouter,
  appointment: appointmentRouter,
  profileDiagnosis: profileDiagnosisRouter,
  diagnosis: diagnosisRouter,
  device: deviceRouter,
  departmentModules: departmentModulesRouter,
  search: searchRouter,
  stock: stockRouter,
  reviewItem: reviewItemRouter,
  user: userRouter,
  invitation: invitationRouter,
  member: memberRouter,
  operations: operationsRouter,
  patientContext: patientContextRouter,
  file: fileRouter,
  form: formRouter,
  wearable: wearableRouter,
  webhooks: webhooksRouter,
  workflow: workflowRouter
};

export type AppRouter = typeof appRouter;
