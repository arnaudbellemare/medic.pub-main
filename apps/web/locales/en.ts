// locales/en.ts
export default {
  common: {
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    error: 'Error',
    success: 'Success',
    backToHome: 'Back to home'
  },
  auth: {
    layout: {
      title: 'Medic.pub',
      subtitle: 'Secure clinical workspace for clinics, patients, and trusted helpers.',
      eyebrow: 'Secure clinical workspace',
      heading: 'Welcome to Medic.pub.',
      intro:
        'Sign in to continue to the clinic workspace or patient portal. Demo accounts are available for quick local testing.',
      values: {
        clinicTitle: 'Clinic workspace',
        clinicDetail: 'Profiles, documents, timelines, and appointments',
        portalTitle: 'Patient portal',
        portalDetail: 'Approved records for patients, helpers, and family',
        evidenceTitle: 'Evidence trail',
        evidenceDetail: 'Source files, device data, decisions, and audit history'
      }
    }
  },
  login: {
    title: 'Login',
    subtitle: 'Sign in to continue to your clinic workspace or patient portal.',
    welcomeBack: 'Welcome back',
    emailPlaceholder: 'Your email address',
    passwordPlaceholder: 'Your password',
    submitButton: 'Sign in',
    submittingButton: 'Signing in...',
    noAccountText: "Don't have an account?",
    createAccountLink: 'Create an account',
    forgotPasswordText: 'Forgot your password?',
    resetPasswordLink: 'Reset my password',
    googleButton: 'Login with Google',
    genericError: 'Unable to sign in.',
    validation: {
      emailRequired: 'Your email address is required.',
      emailInvalid: 'Your email address is invalid.',
      passwordRequired: 'Your password is required.',
      passwordMin: 'Your password must be at least 8 characters long.'
    },
    demo: {
      title: 'Local demo accounts',
      passwordHint: 'Password: Password123!',
      clinicLabel: 'Clinic admin',
      clinicDescription: 'Open the dashboard and clinical workspace',
      patientLabel: 'Patient portal',
      patientDescription: 'Open patient records and security views'
    }
  },
  register: {
    title: 'Create an account',
    subtitle: 'Create a clinic workspace for patient records, documents, timelines, and care teams.',
    nameLabel: 'Name',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'Your email address',
    passwordPlaceholder: 'Your password',
    confirmPasswordPlaceholder: 'Confirm your password',
    submitButton: 'Sign up',
    submittingButton: 'Signing up...',
    hasAccountText: 'Already have an account?',
    signInLink: 'Sign in'
  },
  forgotPassword: {
    title: 'Forgot your password?',
    subtitle: 'Please enter your email address below to receive a password reset link.',
    emailPlaceholder: 'e.g. john.doe@example.com',
    submitButton: 'Get reset link',
    successMessage: 'A reset link has been sent to your email address.'
  },
  resetPassword: {
    title: 'Reset your password',
    subtitle: 'Please check your email to reset your password.',
    errorMessage: 'There was a problem resetting your password.',
    submitButton: 'Reset Password',
    submittingButton: 'Resetting...',
    passwordMismatchError: 'Passwords do not match.',
    successMessage: 'Your password has been successfully reset.'
  },
  verifyEmail: {
    title: 'Email Verification',
    subtitle: 'Please check your email to activate your account.',
    sentMessage: 'A verification link has been sent to',
    accessInboxButton: 'Access my inbox'
  },
  appointment: {
    title: 'Appointments',
    addButton: 'Add appointment',
    createTitle: 'Add a new appointment',
    updateTitle: 'Edit',
    notFound: 'Appointment not found',
    confirmDelete: 'Are you sure you want to delete this appointment?',
    form: {
      sections: {
        basic: 'Appointment information',
        dateTime: 'Date and time',
        doctorLocation: 'Doctor and location',
        notes: 'Notes'
      },
      fields: {
        title: 'Title',
        titlePlaceholder: 'e.g. Consultation with Dr. Smith',
        type: 'Type',
        typePlaceholder: 'Select a type',
        status: 'Status',
        statusPlaceholder: 'Select a status',
        description: 'Description',
        descriptionPlaceholder: 'Appointment description...',
        startDate: 'Start date and time',
        endDate: 'End date and time',
        doctor: 'Doctor',
        doctorPlaceholder: 'Select a doctor',
        location: 'Location',
        locationPlaceholder: 'e.g. Medical office, 123 Peace Street',
        virtualMeeting: 'Virtual meeting link',
        virtualMeetingPlaceholder: 'e.g. https://meet.google.com/abc-defg-hij',
        notes: 'Notes',
        notesPlaceholder: 'Additional notes about the appointment...'
      },
      buttons: {
        cancel: 'Cancel',
        create: 'Create',
        update: 'Update',
        saving: 'Saving...'
      }
    },
    list: {
      columns: {
        title: 'Title',
        doctor: 'Doctor',
        type: 'Type',
        status: 'Status',
        startDate: 'Start date',
        location: 'Location',
        createdAt: 'Created on',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      filters: {
        title: 'Title',
        type: 'Type',
        status: 'Status',
        startDate: 'Start date'
      },
      noDoctor: 'No doctor',
      unknownDoctor: 'Unknown doctor'
    },
    types: {
      ROUTINE_CHECKUP: 'Routine checkup',
      FOLLOW_UP: 'Follow-up',
      EMERGENCY: 'Emergency',
      CONSULTATION: 'Consultation',
      PROCEDURE: 'Procedure',
      VACCINATION: 'Vaccination',
      THERAPY: 'Therapy',
      OTHER: 'Other'
    },
    statuses: {
      SCHEDULED: 'Scheduled',
      CONFIRMED: 'Confirmed',
      CANCELLED: 'Cancelled',
      COMPLETED: 'Completed',
      NO_SHOW: 'No show'
    }
  },
  users: {
    title: 'Users',
    columns: {
      avatar: 'Avatar',
      name: 'Name',
      email: 'Email',
      role: 'Role',
      createdAt: 'Created on'
    },
    roles: {
      ADMIN: 'Administrator',
      USER: 'User'
    },
    filters: {
      name: 'Name',
      email: 'Email',
      role: 'Role',
      createdAt: 'Created on'
    }
  },
  sidebar: {
    sections: {
      general: 'GENERAL',
      healthData: 'HEALTH DATA',
      profile: 'PROFILE',
      admin: 'ADMIN'
    },
    items: {
      dashboard: 'Dashboard',
      documents: 'Documents',
      medicalData: 'Medical Data',
      members: 'Members',
      history: 'History',
      settings: 'Settings',
      users: 'Users',
      diagnosis: 'Diagnosis'
    }
  },
  medicalDataLayout: {
    tabs: {
      general: 'General',
      diagnosis: 'Diagnosis',
      doctors: 'Doctors',
      appointments: 'Appointments'
    }
  },
  globalSearch: {
    placeholder: 'Search...',
    title: 'Global search',
    noResults: 'No results found for',
    minChars: 'Type at least 2 characters to start searching',
    sections: {
      documents: 'Documents',
      doctors: 'Doctors',
      appointments: 'Appointments',
      diagnoses: 'Diagnoses'
    },
    types: {
      document: 'Document',
      doctor: 'Doctor',
      appointment: 'Appointment',
      diagnosis: 'Diagnosis'
    }
  },
  upload: {
    dragDrop: 'Drag and drop your file here, or click to select',
    loading: 'Loading...'
  },
  dashboard: {
    welcome: 'Welcome to your profile',
    medicalData: 'MEDICAL DATA',
    documents: 'DOCUMENTS',
    cards: {
      documents: 'Documents',
      diagnosis: 'Diagnosis',
      doctors: 'Doctors',
      appointments: 'Appointments'
    },
    sections: {
      yourDiagnoses: 'Your diagnoses',
      yourDoctors: 'Your doctors',
      yourAppointments: 'Your appointments'
    },
    labels: {
      diagnosedOn: 'Diagnosed on',
      on: 'On',
      viewAll: 'View all'
    },
    workspace: {
      fallbackRole: 'clinical workspace',
      clinicalInbox: 'Clinical inbox',
      upload: 'Upload',
      openQueue: 'Open queue',
      viewAll: 'View all',
      todaysFlow: "Today's clinical flow",
      todaysFlowSubtitle: 'The highest-signal patient work in one place.',
      reviewQueue: 'Review queue',
      reviewQueueDescription: 'Imports, uploads, and patient events that need confirmation.',
      ready: 'Ready',
      consultationPrep: 'Consultation prep',
      consultationPrepDescription: 'Recent documents, diagnoses, and appointments ready before the encounter.',
      active: 'Active',
      setup: 'Setup',
      recentDocumentsSubtitle: 'Latest files available for clinical review.',
      noUpcomingAppointments: 'No upcoming appointments.',
      noDiagnoses: 'No diagnoses recorded.',
      fastRetrieval: 'Fast retrieval',
      fastRetrievalDescription: 'Search, upload, review, and open the patient timeline from a calmer workspace.',
      shortcuts: {
        documents: 'Documents',
        timeline: 'Timeline',
        inbox: 'Inbox',
        portal: 'Portal'
      }
    },
    medicalProfile: {
      title: 'Personal Medical Record',
      sections: {
        personalInfo: 'Personal Information',
        diagnoses: 'Diagnoses',
        doctors: 'Doctors',
        appointments: 'Appointments'
      },
      fields: {
        fullName: 'Full name',
        dateOfBirth: 'Date of birth',
        gender: 'Gender',
        email: 'Email',
        phone: 'Phone',
        address: 'Address',
        notes: 'Notes'
      },
      empty: {
        diagnoses: 'No diagnosis recorded',
        doctors: 'No doctor recorded',
        appointments: 'No appointment scheduled'
      }
    },
    tableColumns: {
      title: 'Title',
      description: 'Description',
      type: 'Type',
      date: 'Date',
      createdOn: 'Created on'
    },
    checklist: {
      title: 'Your checklist',
      completed: 'completed',
      start: 'Start',
      items: {
        uploadFirstDocument: 'Upload your first document',
        addFirstDoctor: 'Add your first doctor',
        addFirstAppointment: 'Add your first appointment',
        addFirstDiagnosis: 'Add your first diagnosis'
      }
    },
    documentTypes: {
      INSURANCE: 'Insurance',
      PRESCRIPTION: 'Prescription',
      LAB_RESULT: 'Lab result',
      DISCHARGE_SUMMARY: 'Discharge Summary',
      CONSENT_FORMS: 'Consent Forms',
      MEDICAL_HISTORY: 'Medical History',
      PROGRESS_NOTES: 'Progress Notes',
      DIAGNOSES: 'Diagnoses',
      OPERATIVE_REPORTS: 'Operative Reports',
      ADMISSION_NOTES: 'Admission Notes',
      ADVANCE_DIRECTIVES: 'Advance Directives',
      CLINICAL_NOTES: 'Clinical Notes',
      FINANCIAL_INFORMATION: 'Financial Information',
      IDENTIFICATION_INFORMATION: 'Identification Information',
      PATIENT_EOBS: 'Patient EOBs',
      REFERRALS: 'Referrals',
      ADMINISTRATIVE_RECORDS: 'Administrative Records',
      ALLERGIES: 'Allergies',
      FAMILY_HISTORY: 'Family History',
      MEDICATION_RECORDS: 'Medication Records',
      PATIENT_INFORMATION_FORM: 'Patient Information Form',
      TREATMENT_HISTORY: 'Treatment History',
      OTHER: 'Other'
    }
  },
  diagnosis: {
    title: 'Diagnoses',
    addButton: 'Add diagnosis',
    createTitle: 'Add a new diagnosis',
    updateTitle: 'Edit',
    notFound: 'Diagnosis not found',
    confirmDelete: 'Are you sure you want to delete this diagnosis?',
    form: {
      sections: {
        basic: 'Basic information',
        coding: 'Coding system',
        hierarchy: 'Hierarchical structure',
        properties: 'Properties',
        links: 'Links and references'
      },
      fields: {
        code: 'Code',
        codePlaceholder: 'e.g. 1A00',
        name: 'Name',
        namePlaceholder: 'e.g. Cholera',
        description: 'Description',
        descriptionPlaceholder: 'Diagnosis description...',
        codingSystem: 'Coding system',
        codingSystemPlaceholder: 'Select a system',
        codingSystemVersion: 'System version',
        codingSystemVersionPlaceholder: 'e.g. 2025',
        blockId: 'Block ID',
        blockIdPlaceholder: 'e.g. BlockA00-A09',
        parentCode: 'Parent code',
        parentCodePlaceholder: 'e.g. 1A0',
        depth: 'Depth',
        depthPlaceholder: 'e.g. 3',
        chapter: 'Chapter',
        chapterPlaceholder: 'e.g. 01 Certain infectious or parasitic diseases',
        classKind: 'Class type',
        classKindPlaceholder: 'e.g. category',
        isCategory: 'Category',
        isCategoryPlaceholder: 'e.g. true'
      },
      buttons: {
        cancel: 'Cancel',
        create: 'Create',
        update: 'Update',
        saving: 'Saving...'
      }
    },
    list: {
      columns: {
        code: 'Code',
        name: 'Name',
        properties: 'Properties',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      filters: {
        code: 'Code',
        name: 'Name'
      },
      properties: {
        leaf: 'Leaf',
        residual: 'Residual',
        primaryLocation: 'Primary location'
      }
    }
  },
  doctor: {
    title: 'Doctors',
    addButton: 'Add doctor',
    createTitle: 'Add a new doctor',
    updateTitle: 'Edit',
    notFound: 'Doctor not found',
    confirmDelete: 'Are you sure you want to delete this doctor?',
    form: {
      sections: {
        personal: 'Personal information',
        practice: 'Practice information',
        contact: 'Contact',
        insurance: 'Insurance and hours',
        additional: 'Additional information'
      },
      fields: {
        firstName: 'First name',
        firstNamePlaceholder: 'e.g. John',
        lastName: 'Last name',
        lastNamePlaceholder: 'e.g. Smith',
        specialty: 'Specialty',
        specialtyPlaceholder: 'Select a specialty',
        licenseNumber: 'License number',
        licenseNumberPlaceholder: 'e.g. 123456789',
        practiceName: 'Practice name',
        practiceNamePlaceholder: 'e.g. Downtown Medical Center',
        address: 'Address',
        addressPlaceholder: 'e.g. 123 Main Street',
        city: 'City',
        cityPlaceholder: 'e.g. New York',
        state: 'State/Region',
        statePlaceholder: 'e.g. New York',
        zipCode: 'Zip code',
        zipCodePlaceholder: 'e.g. 10001',
        phoneNumber: 'Phone',
        phoneNumberPlaceholder: 'e.g. (555) 123-4567',
        email: 'Email',
        emailPlaceholder: 'e.g. doctor@example.com',
        website: 'Website',
        websitePlaceholder: 'e.g. https://www.example-practice.com',
        acceptsInsurance: 'Accepts insurance',
        acceptedInsurances: 'Accepted insurances',
        acceptedInsurancesPlaceholder: 'e.g. Medicare, Blue Cross, Aetna...',
        officeHours: 'Office hours',
        officeHoursPlaceholder: 'e.g. Mon-Fri: 9am-6pm, Sat: 9am-12pm',
        rating: 'Rating (1-5)',
        ratingPlaceholder: 'e.g. 4',
        isPreferred: 'Preferred doctor',
        notes: 'Notes',
        notesPlaceholder: 'Personal notes about this doctor...'
      },
      buttons: {
        cancel: 'Cancel',
        create: 'Create',
        update: 'Update',
        saving: 'Saving...'
      }
    },
    list: {
      columns: {
        fullName: 'Full name',
        specialty: 'Specialty',
        email: 'Email',
        createdAt: 'Created on',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      filters: {
        firstName: 'First name',
        lastName: 'Last name',
        specialty: 'Specialty'
      }
    },
    specialties: {
      GENERAL_PRACTITIONER: 'General Practitioner',
      CARDIOLOGIST: 'Cardiologist',
      DERMATOLOGIST: 'Dermatologist',
      ENT_SPECIALIST: 'ENT Specialist',
      GYNECOLOGIST: 'Gynecologist',
      NEUROSURGEON: 'Neurosurgeon',
      ORTHOPEDIC_SURGEON: 'Orthopedic Surgeon',
      PEDIATRICIAN: 'Pediatrician',
      PSYCHIATRIST: 'Psychiatrist'
    }
  },
  document: {
    title: 'Documents',
    addButton: 'Add document',
    createTitle: 'Create a new document',
    updateTitle: 'Update',
    notFound: 'Document not found',
    confirmDelete: 'Are you sure you want to delete this document?',
    downloadFile: 'Download file',
    fileType: 'File type:',
    openInNewTab: 'Open file in new tab',
    documentPreview: 'Document preview',
    types: {
      INSURANCE: 'Insurance',
      PRESCRIPTION: 'Prescription',
      LAB_RESULT: 'Lab Result',
      DISCHARGE_SUMMARY: 'Discharge Summary',
      CONSENT_FORMS: 'Consent Forms',
      MEDICAL_HISTORY: 'Medical History',
      PROGRESS_NOTES: 'Progress Notes',
      DIAGNOSES: 'Diagnoses',
      OPERATIVE_REPORTS: 'Operative Reports',
      ADMISSION_NOTES: 'Admission Notes',
      ADVANCE_DIRECTIVES: 'Advance Directives',
      CLINICAL_NOTES: 'Clinical Notes',
      FINANCIAL_INFORMATION: 'Financial Information',
      IDENTIFICATION_INFORMATION: 'Identification Information',
      PATIENT_EOBS: 'Patient EOBs',
      REFERRALS: 'Referrals',
      ADMINISTRATIVE_RECORDS: 'Administrative Records',
      ALLERGIES: 'Allergies',
      FAMILY_HISTORY: 'Family History',
      MEDICATION_RECORDS: 'Medication Records',
      PATIENT_INFORMATION_FORM: 'Patient Information Form',
      TREATMENT_HISTORY: 'Treatment History',
      OTHER: 'Other'
    },
    form: {
      fields: {
        title: 'Title',
        titlePlaceholder: 'ex: New document',
        type: 'Type',
        typePlaceholder: 'Select a type',
        documentDate: "Document's date",
        description: 'Description',
        descriptionPlaceholder: 'Document description...',
        file: 'File'
      },
      buttons: {
        goBack: 'Go Back',
        saving: 'Saving...',
        create: 'Create document',
        update: 'Update document'
      }
    },
    list: {
      columns: {
        title: 'Title',
        description: 'Description',
        type: 'Type',
        date: 'Date',
        createdAt: 'Created on',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      filters: {
        title: 'Title',
        type: 'Type',
        createdAt: 'Created on'
      }
    },
    workspace: {
      subtitle: 'File-system workspace for patient documents, device-export artifacts, review states, and portal-ready records.',
      empty: 'No documents match this view.',
      views: {
        all: 'All',
        review: 'Needs review',
        shared: 'Shared with patient',
        archived: 'Archived'
      },
      sourceViews: {
        all: 'All files',
        clinic: 'Clinic shared',
        patient: 'Patient uploads',
        myUploads: 'My uploads',
        device: 'Device imports'
      },
      sources: {
        clinic: 'Clinic shared',
        patient: 'Patient upload',
        device: 'Device import'
      },
      folders: {
        title: 'Folders',
        all: 'All folders',
        clinical: 'Clinical record',
        clinicalDescription: 'Notes, summaries, history, and clinical forms.',
        labs: 'Labs and diagnostics',
        labsDescription: 'Lab results, device exports, and diagnostic artifacts.',
        medication: 'Medication',
        medicationDescription: 'Prescriptions, treatment plans, and medication records.',
        admin: 'Administrative',
        adminDescription: 'Insurance, consent, identity, referrals, and billing files.'
      },
      status: {
        needsReview: 'Needs review',
        shareReady: 'Share-ready',
        filed: 'Filed'
      },
      labels: {
        searchFiles: 'Search files',
        searchPlaceholder: 'Search documents, sources, types...',
        sourceKey: 'Source key',
        documentDate: 'Document date',
        added: 'Added',
        securePreview: 'Secure preview placeholder',
        noDescription: 'No description provided.',
        selectItem: 'Select a document to inspect details, source, and actions.',
        root: 'Patient files',
        listView: 'List view',
        gridView: 'Grid view',
        items: 'items',
        name: 'Name',
        status: 'Status',
        type: 'Type',
        date: 'Date',
        fileDetails: 'File details',
        filePreview: 'File preview',
        contentType: 'Content type',
        size: 'Size',
        pendingMetadata: 'Pending metadata'
      }
    }
  },
  history: {
    title: 'Access History',
    viewResource: 'View resource',
    columns: {
      user: 'User',
      action: 'Action',
      resourceType: 'Resource Type',
      status: 'Status',
      dateTime: 'Date/Time',
      actions: 'Actions'
    },
    status: {
      success: 'Success',
      failure: 'Failure'
    },
    actions: {
      CREATE: 'Creation',
      READ: 'Reading',
      UPDATE: 'Update',
      DELETE: 'Deletion',
      EXPORT: 'Export',
      PRINT: 'Print',
      SHARE: 'Share',
      LOGIN: 'Login',
      LOGOUT: 'Logout',
      GRANT_ACCESS: 'Grant Access',
      REVOKE_ACCESS: 'Revoke Access',
      OTHER: 'Other'
    },
    resourceTypes: {
      PROFILE: 'Profile',
      DOCUMENT: 'Document',
      DIAGNOSIS: 'Diagnosis',
      APPOINTMENT: 'Appointment',
      DOCTOR: 'Doctor',
      MEMBER: 'Member',
      INVITATION: 'Invitation',
      WEARABLE_CONNECTION: 'Wearable connection',
      WEARABLE_METRIC: 'Wearable metric',
      OTHER: 'Other'
    },
    filters: {
      user: 'User',
      action: 'Action',
      resourceType: 'Resource Type',
      status: 'Status',
      date: 'Date'
    }
  },
  member: {
    createTitle: 'Invite a new member',
    updateTitle: 'Edit member',
    loadingError: 'Error loading member',
    invitationTitle: "You have been invited to join {firstName} {lastName}'s profile",
    invalidInvitationToken: 'This invitation link is missing or invalid.',
    alreadyLoggedIn: 'You are already logged in as {name}.',
    createAccountMessage: 'Create an account with your email address to accept the invitation.',
    title: 'Members',
    addButton: 'Invite a member',
    relationTypes: {
      OWNER: 'Owner',
      FAMILY: 'Family',
      FRIEND: 'Friend',
      DOCTOR: 'Doctor',
      OTHER: 'Other'
    },
    clinicRoles: {
      ADMIN: 'Admin',
      DOCTOR: 'Doctor',
      NURSE: 'Nurse',
      RECEPTIONIST: 'Receptionist',
      PATIENT: 'Patient',
      FINANCE: 'Finance',
      STOCK_MANAGER: 'Stock manager',
      TECHNICIAN: 'Technician'
    },
    accessLevels: {
      NONE: 'No access',
      READ: 'Read',
      WRITE: 'Write'
    },
    form: {
      fields: {
        email: 'Email',
        emailPlaceholder: 'example@email.com',
        relation: 'Relation',
        relationPlaceholder: 'Select a relation',
        clinicRole: 'Clinic role',
        clinicRolePlaceholder: 'Select a role',
        documentAccessLevel: 'Document access level',
        doctorAccessLevel: 'Doctor access level',
        diagnosisAccessLevel: 'Diagnosis access level',
        appointmentAccessLevel: 'Appointment access level',
        profileAccessLevel: 'Profile access level',
        historyAccessLevel: 'History access level',
        memberAccessLevel: 'Member access level',
        accessLevelPlaceholder: 'Select a level'
      },
      buttons: {
        showAdvanced: 'Show advanced options',
        hideAdvanced: 'Hide advanced options',
        cancel: 'Cancel',
        sending: 'Sending...',
        sendInvitation: 'Send invitation',
        update: 'Update member'
      }
    },
    invitation: {
      buttons: {
        accepting: 'Accepting...',
        accept: 'Accept Invitation',
        ignore: 'Ignore Invitation',
        createAccount: 'Create Account'
      }
    },
    list: {
      columns: {
        user: 'User',
        relation: 'Relation',
        clinicRole: 'Clinic role',
        addedOn: 'Added on',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      confirmDelete: 'Are you sure you want to delete this member?',
      filters: {
        relation: 'Relation',
        clinicRole: 'Clinic role',
        user: 'User',
        createdAt: 'Created on'
      }
    }
  },
  profile: {
    createTitle: 'Add a new profile',
    updateTitle: 'Update',
    updateCurrentTitle: 'Update your profile',
    onboardingTitle: 'Welcome! Create your first profile.',
    notFound: 'Profile not found',
    subtitle:
      'Please provide the necessary information to personalize each profile for health monitoring and access management.',
    title: 'Profiles',
    addNewProfile: 'Add a new profile',
    manageProfiles: 'Manage profiles',
    logOut: 'Log out',
    selectProfile: 'Select',
    selecting: 'Selecting...',
    view: 'View',
    prefixes: {
      mr: 'Mr. ',
      mrs: 'Mrs. '
    },
    form: {
      fields: {
        firstName: 'First Name',
        firstNamePlaceholder: 'John',
        lastName: 'Last Name',
        lastNamePlaceholder: 'Doe',
        email: 'Email Address',
        emailPlaceholder: 'example@mail.com',
        dateOfBirth: 'Date of Birth',
        gender: 'Gender',
        genderPlaceholder: 'Select',
        address: 'Address',
        addressPlaceholder: 'Enter your address here',
        phoneNumber: 'Phone Number',
        phoneNumberPlaceholder: '+1 234 567 890',
        notes: 'Notes',
        notesPlaceholder: 'Type here...'
      },
      genderOptions: {
        male: 'Male',
        female: 'Female',
        other: 'Other',
        preferNotToSay: 'Prefer not to say'
      },
      buttons: {
        goBack: 'Go back',
        saving: 'Saving...',
        create: 'Create Profile',
        update: 'Update Profile'
      }
    },
    dangerZone: {
      title: 'Danger Zone',
      description: 'If you want to delete your profile, please click the button below.',
      holdInstruction: 'Hold the button for 3 seconds to open the confirmation.',
      deleteButton: 'Delete profile',
      confirmTitle: 'Confirm deletion',
      confirmDescription:
        'Are you sure you want to delete this profile? This action is irreversible and all data associated with this profile will be permanently lost.',
      cancelButton: 'Cancel',
      deleting: 'Deleting...',
      deleteForever: 'Delete permanently'
    }
  },
  profileDiagnosis: {
    title: 'Diagnoses',
    addButton: 'Add diagnosis',
    createTitle: 'Add a new diagnosis',
    updateTitle: 'Edit diagnosis',
    notFound: 'Diagnosis not found',
    confirmDelete: 'Are you sure you want to delete this diagnosis?',
    searchPlaceholder: 'Search for a diagnosis...',
    searchEmpty: {
      searching: 'Searching...',
      minChars: 'Type at least 4 characters to search',
      noResults: 'No diagnosis found.'
    },
    severities: {
      MILD: 'Mild',
      MODERATE: 'Moderate',
      SEVERE: 'Severe',
      LIFE_THREATENING: 'Life-threatening'
    },
    statuses: {
      ACTIVE: 'Active',
      CHRONIC: 'Chronic',
      REMISSION: 'Remission',
      CURED: 'Cured',
      MANAGED: 'Managed',
      UNKNOWN: 'Unknown'
    },
    form: {
      sections: {
        diagnosis: 'Diagnosis',
        general: 'General information',
        dates: 'Important dates',
        medical: 'Medical information'
      },
      fields: {
        diagnosis: 'Diagnosis',
        severity: 'Severity',
        severityPlaceholder: 'Select a severity',
        status: 'Status',
        statusPlaceholder: 'Select a status',
        firstObserved: 'First observed',
        lastOccurrence: 'Last occurrence',
        diagnosedBy: 'Diagnosed by',
        diagnosedByPlaceholder: 'e.g. Dr. Martin Smith',
        personalSymptoms: 'Personal symptoms',
        personalSymptomsPlaceholder: 'Describe your personal symptoms...',
        personalTriggers: 'Personal triggers',
        personalTriggersPlaceholder: 'Describe the factors that trigger your symptoms...',
        treatment: 'Treatment',
        treatmentPlaceholder: 'Describe the current treatment...',
        notes: 'Notes',
        notesPlaceholder: 'Additional notes...'
      },
      buttons: {
        cancel: 'Cancel',
        saving: 'Saving...',
        create: 'Create',
        update: 'Update'
      }
    },
    list: {
      columns: {
        diagnosis: 'Diagnosis',
        severity: 'Severity',
        status: 'Status',
        createdAt: 'Created on',
        actions: 'Actions'
      },
      actions: {
        edit: 'Edit',
        delete: 'Delete'
      },
      filters: {
        severity: 'Severity',
        status: 'Status',
        active: 'Active',
        diagnosedBy: 'Diagnosed by',
        firstObserved: 'First observed'
      },
      activeOptions: {
        yes: 'Yes',
        no: 'No'
      },
      diagnosisInfo: {
        number: 'Diagnosis #',
        by: 'By:'
      }
    }
  }
} as const;
