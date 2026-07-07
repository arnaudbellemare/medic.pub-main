import { appointmentRouter } from './appointment';
import { clinicalSessionRouter } from './clinical-session';
import { deviceRouter } from './device';
import { diagnosisRouter } from './diagnosis';
import { doctorRouter } from './doctor';
import { documentRouter } from './document';
import { fileRouter } from './file';
import { historyRouter } from './history';
import { hospitalOperationsRouter } from './hospital-operations';
import { invitationRouter } from './invitation';
import { memberRouter } from './member';
import { profileRouter } from './profile';
import { profileDiagnosisRouter } from './profile-diagnosis';
import { reviewItemRouter } from './review-item';
import { searchRouter } from './search';
import { stockRouter } from './stock';
import { userRouter } from './user';
import { wearableRouter } from './wearable';

export const appRouter = {
  document: documentRouter,
  clinicalSession: clinicalSessionRouter,
  profile: profileRouter,
  history: historyRouter,
  hospitalOperations: hospitalOperationsRouter,
  doctor: doctorRouter,
  appointment: appointmentRouter,
  profileDiagnosis: profileDiagnosisRouter,
  diagnosis: diagnosisRouter,
  device: deviceRouter,
  search: searchRouter,
  stock: stockRouter,
  reviewItem: reviewItemRouter,
  user: userRouter,
  invitation: invitationRouter,
  member: memberRouter,
  file: fileRouter,
  wearable: wearableRouter
};

export type AppRouter = typeof appRouter;
