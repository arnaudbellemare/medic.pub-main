// locales/fr.ts
export default {
  common: {
    email: 'Email',
    password: 'Mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    error: 'Erreur',
    success: 'Succès',
    backToHome: "Retour à l'accueil"
  },
  auth: {
    layout: {
      title: 'Medic.pub',
      subtitle: 'Votre santé, sécurisée et accessible partout.',
      eyebrow: 'Espace clinique sécurisé',
      heading: 'Bienvenue sur Medic.pub.',
      intro:
        "Connectez-vous pour accéder à l'espace clinique ou au portail patient. Des comptes de démonstration sont disponibles pour tester en local.",
      values: {
        clinicTitle: 'Espace clinique',
        clinicDetail: 'Profils, documents, chronologies et rendez-vous',
        portalTitle: 'Portail patient',
        portalDetail: 'Dossiers approuvés pour les patients, les aidants et la famille',
        evidenceTitle: 'Traçabilité',
        evidenceDetail: "Fichiers sources, données d'appareils, décisions et historique d'audit"
      }
    }
  },
  login: {
    title: 'Se connecter',
    subtitle: 'Veuillez vous connecter pour accéder à votre compte.',
    welcomeBack: 'Bon retour',
    emailPlaceholder: 'Votre adresse email',
    passwordPlaceholder: 'Votre mot de passe',
    submitButton: 'Se connecter',
    submittingButton: 'Connexion...',
    noAccountText: "Vous n'avez pas de compte ?",
    createAccountLink: 'Créer un compte',
    forgotPasswordText: 'Mot de passe oublié ?',
    resetPasswordLink: 'Réinitialiser mon mot de passe',
    googleButton: 'Se connecter avec Google',
    genericError: 'Connexion impossible.',
    validation: {
      emailRequired: 'Votre adresse email est requise.',
      emailInvalid: 'Votre adresse email est invalide.',
      passwordRequired: 'Votre mot de passe est requis.',
      passwordMin: 'Votre mot de passe doit contenir au moins 8 caractères.'
    },
    demo: {
      title: 'Comptes démo locaux',
      passwordHint: 'Mot de passe : Password123!',
      clinicLabel: 'Admin clinique',
      clinicDescription: "Ouvrir le tableau de bord et l'espace clinique",
      patientLabel: 'Portail patient',
      patientDescription: 'Ouvrir les dossiers patients et les vues sécurité'
    }
  },
  register: {
    title: 'Créer un compte',
    subtitle: 'Inscrivez-vous pour rejoindre notre plateforme.',
    nameLabel: 'Nom',
    namePlaceholder: 'Votre nom',
    emailPlaceholder: 'Votre adresse email',
    passwordPlaceholder: 'Votre mot de passe',
    confirmPasswordPlaceholder: 'Confirmez votre mot de passe',
    submitButton: "S'inscrire",
    submittingButton: 'Inscription...',
    hasAccountText: 'Vous avez déjà un compte ?',
    signInLink: 'Se connecter'
  },
  forgotPassword: {
    title: 'Mot de passe oublié ?',
    subtitle: 'Veuillez saisir votre adresse email ci-dessous pour recevoir un lien de réinitialisation.',
    emailPlaceholder: 'ex. jean.dupont@exemple.com',
    submitButton: 'Obtenir le lien de réinitialisation',
    successMessage: 'Un lien de réinitialisation a été envoyé à votre adresse email.'
  },
  resetPassword: {
    title: 'Réinitialiser votre mot de passe',
    subtitle: 'Veuillez vérifier votre email pour réinitialiser votre mot de passe.',
    errorMessage: 'Il y a eu un problème lors de la réinitialisation de votre mot de passe.',
    submitButton: 'Réinitialiser le mot de passe',
    submittingButton: 'Réinitialisation...',
    passwordMismatchError: 'Les mots de passe ne correspondent pas.',
    successMessage: 'Votre mot de passe a été réinitialisé avec succès.'
  },
  verifyEmail: {
    title: "Vérification de l'email",
    subtitle: 'Veuillez vérifier votre email pour activer votre compte.',
    sentMessage: 'Un lien de vérification a été envoyé à',
    accessInboxButton: 'Accéder à ma boîte mail'
  },
  appointment: {
    title: 'Rendez-vous',
    addButton: 'Ajouter un rendez-vous',
    createTitle: 'Ajouter un nouveau rendez-vous',
    updateTitle: 'Modifier',
    notFound: 'Rendez-vous non trouvé',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce rendez-vous ?',
    form: {
      sections: {
        basic: 'Informations du rendez-vous',
        dateTime: 'Date et heure',
        doctorLocation: 'Docteur et lieu',
        notes: 'Notes'
      },
      fields: {
        title: 'Titre',
        titlePlaceholder: 'ex: Consultation avec Dr. Dupont',
        type: 'Type',
        typePlaceholder: 'Sélectionner un type',
        status: 'Statut',
        statusPlaceholder: 'Sélectionner un statut',
        description: 'Description',
        descriptionPlaceholder: 'Description du rendez-vous...',
        startDate: 'Date et heure de début',
        endDate: 'Date et heure de fin',
        doctor: 'Docteur',
        doctorPlaceholder: 'Sélectionner un docteur',
        location: 'Lieu',
        locationPlaceholder: 'ex: Cabinet médical, 123 rue de la Paix',
        virtualMeeting: 'Lien de rendez-vous virtuel',
        virtualMeetingPlaceholder: 'ex: https://meet.google.com/abc-defg-hij',
        notes: 'Notes',
        notesPlaceholder: 'Notes additionnelles sur le rendez-vous...'
      },
      buttons: {
        cancel: 'Annuler',
        create: 'Créer',
        update: 'Mettre à jour',
        saving: 'Enregistrement...'
      }
    },
    list: {
      columns: {
        title: 'Titre',
        doctor: 'Docteur',
        type: 'Type',
        status: 'Statut',
        startDate: 'Date de début',
        location: 'Lieu',
        createdAt: 'Créé le',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      filters: {
        title: 'Titre',
        type: 'Type',
        status: 'Statut',
        startDate: 'Date de début'
      },
      noDoctor: 'Aucun docteur',
      unknownDoctor: 'Docteur inconnu'
    },
    types: {
      ROUTINE_CHECKUP: 'Contrôle de routine',
      FOLLOW_UP: 'Suivi',
      EMERGENCY: 'Urgence',
      CONSULTATION: 'Consultation',
      PROCEDURE: 'Procédure',
      VACCINATION: 'Vaccination',
      THERAPY: 'Thérapie',
      OTHER: 'Autre'
    },
    statuses: {
      SCHEDULED: 'Programmé',
      CONFIRMED: 'Confirmé',
      CANCELLED: 'Annulé',
      COMPLETED: 'Terminé',
      NO_SHOW: 'Absent'
    }
  },
  users: {
    title: 'Utilisateurs',
    columns: {
      avatar: 'Avatar',
      name: 'Nom',
      email: 'Email',
      role: 'Role',
      createdAt: 'Créé le'
    },
    roles: {
      ADMIN: 'Administrateur',
      USER: 'Utilisateur'
    },
    filters: {
      name: 'Nom',
      email: 'Email',
      role: 'Role',
      createdAt: 'Créé le'
    }
  },
  sidebar: {
    sections: {
      general: 'GENERAL',
      healthData: 'DONNEES SANTE',
      profile: 'PROFIL',
      admin: 'ADMIN'
    },
    items: {
      dashboard: 'Tableau de bord',
      documents: 'Documents',
      medicalData: 'Données médicales',
      members: 'Membres',
      history: 'Historique',
      settings: 'Paramètres',
      users: 'Utilisateurs',
      diagnosis: 'Diagnostics'
    }
  },
  medicalDataLayout: {
    tabs: {
      general: 'Général',
      diagnosis: 'Diagnostics',
      doctors: 'Docteurs',
      appointments: 'Rendez-vous'
    }
  },
  globalSearch: {
    placeholder: 'Rechercher...',
    title: 'Recherche globale',
    noResults: 'Aucun résultat trouvé pour',
    minChars: 'Tapez au moins 2 caractères pour commencer la recherche',
    sections: {
      documents: 'Documents',
      doctors: 'Docteurs',
      appointments: 'Rendez-vous',
      diagnoses: 'Diagnostics'
    },
    types: {
      document: 'Document',
      doctor: 'Docteur',
      appointment: 'Rendez-vous',
      diagnosis: 'Diagnostic'
    }
  },
  upload: {
    dragDrop: 'Glissez-déposez votre fichier ici, ou cliquez pour sélectionner',
    loading: 'Chargement...'
  },
  dashboard: {
    welcome: 'Bienvenue sur votre profil',
    medicalData: 'DONNEES MEDICALES',
    documents: 'DOCUMENTS',
    cards: {
      documents: 'Documents',
      diagnosis: 'Diagnostics',
      doctors: 'Docteurs',
      appointments: 'Rendez-vous'
    },
    sections: {
      yourDiagnoses: 'Vos diagnostics',
      yourDoctors: 'Vos docteurs',
      yourAppointments: 'Vos rendez-vous'
    },
    labels: {
      diagnosedOn: 'Diagnostiqué le',
      on: 'Le',
      viewAll: 'Voir tout'
    },
    workspace: {
      fallbackRole: 'espace clinique',
      clinicalInbox: 'Boîte clinique',
      upload: 'Téléverser',
      openQueue: 'Ouvrir la file',
      viewAll: 'Voir tout',
      todaysFlow: "Flux clinique d'aujourd'hui",
      todaysFlowSubtitle: 'Le travail patient le plus important, au même endroit.',
      reviewQueue: 'File de revue',
      reviewQueueDescription: 'Imports, téléversements et événements patients à confirmer.',
      ready: 'Prêt',
      consultationPrep: 'Préparation consultation',
      consultationPrepDescription: 'Documents, diagnostics et rendez-vous récents prêts avant la rencontre.',
      active: 'Actif',
      setup: 'Configuration',
      recentDocumentsSubtitle: 'Derniers fichiers disponibles pour la revue clinique.',
      noUpcomingAppointments: 'Aucun rendez-vous à venir.',
      noDiagnoses: 'Aucun diagnostic enregistré.',
      fastRetrieval: 'Accès rapide',
      fastRetrievalDescription: 'Rechercher, téléverser, revoir et ouvrir la timeline patient depuis un espace plus calme.',
      shortcuts: {
        documents: 'Documents',
        timeline: 'Timeline',
        inbox: 'Boîte',
        portal: 'Portail'
      }
    },
    medicalProfile: {
      title: 'Fiche médicale personnelle',
      sections: {
        personalInfo: 'Informations personnelles',
        diagnoses: 'Diagnostics',
        doctors: 'Médecins',
        appointments: 'Rendez-vous'
      },
      fields: {
        fullName: 'Nom complet',
        dateOfBirth: 'Date de naissance',
        gender: 'Genre',
        email: 'Email',
        phone: 'Téléphone',
        address: 'Adresse',
        notes: 'Notes'
      },
      empty: {
        diagnoses: 'Aucun diagnostic enregistré',
        doctors: 'Aucun médecin enregistré',
        appointments: 'Aucun rendez-vous programmé'
      }
    },
    tableColumns: {
      title: 'Titre',
      description: 'Description',
      type: 'Type',
      date: 'Date',
      createdOn: 'Créé le'
    },
    checklist: {
      title: 'Votre checklist',
      completed: 'terminé',
      start: 'Commencer',
      items: {
        uploadFirstDocument: 'Téléversez votre premier document',
        addFirstDoctor: 'Ajoutez votre premier médecin',
        addFirstAppointment: 'Ajoutez votre premier rendez-vous',
        addFirstDiagnosis: 'Ajoutez votre premier diagnostic'
      }
    },
    documentTypes: {
      INSURANCE: 'Assurance',
      PRESCRIPTION: 'Prescription',
      LAB_RESULT: 'Résultat de laboratoire',
      DISCHARGE_SUMMARY: 'Résumé de sortie',
      CONSENT_FORMS: 'Formulaires de consentement',
      MEDICAL_HISTORY: 'Antécédents médicaux',
      PROGRESS_NOTES: 'Notes de progression',
      DIAGNOSES: 'Diagnostics',
      OPERATIVE_REPORTS: 'Rapports opératoires',
      ADMISSION_NOTES: "Notes d'admission",
      ADVANCE_DIRECTIVES: 'Directives anticipées',
      CLINICAL_NOTES: 'Notes cliniques',
      FINANCIAL_INFORMATION: 'Informations financières',
      IDENTIFICATION_INFORMATION: "Informations d'identification",
      PATIENT_EOBS: 'EOB patients',
      REFERRALS: 'Orientations',
      ADMINISTRATIVE_RECORDS: 'Dossiers administratifs',
      ALLERGIES: 'Allergies',
      FAMILY_HISTORY: 'Antécédents familiaux',
      MEDICATION_RECORDS: 'Dossiers de médicaments',
      PATIENT_INFORMATION_FORM: "Formulaire d'informations patient",
      TREATMENT_HISTORY: 'Historique de traitement',
      OTHER: 'Autre'
    }
  },
  diagnosis: {
    title: 'Diagnostics',
    addButton: 'Ajouter un diagnostic',
    createTitle: 'Ajouter un nouveau diagnostic',
    updateTitle: 'Modifier',
    notFound: 'Diagnostic non trouvé',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce diagnostic ?',
    form: {
      sections: {
        basic: 'Informations de base',
        coding: 'Système de codage',
        hierarchy: 'Structure hiérarchique',
        properties: 'Propriétés',
        links: 'Liens et références'
      },
      fields: {
        code: 'Code',
        codePlaceholder: 'ex: 1A00',
        name: 'Nom',
        namePlaceholder: 'ex: Choléra',
        description: 'Description',
        descriptionPlaceholder: 'Description du diagnostic...',
        codingSystem: 'Système de codage',
        codingSystemPlaceholder: 'Sélectionner un système',
        codingSystemVersion: 'Version du système',
        codingSystemVersionPlaceholder: 'ex: 2025',
        blockId: 'Block ID',
        blockIdPlaceholder: 'ex: BlockA00-A09',
        parentCode: 'Code parent',
        parentCodePlaceholder: 'ex: 1A0',
        depth: 'Profondeur',
        depthPlaceholder: 'ex: 3',
        chapter: 'Chapitre',
        chapterPlaceholder: 'ex: 01 Certaines maladies infectieuses ou parasitaires',
        classKind: 'Type de classe',
        classKindPlaceholder: 'ex: category',
        isCategory: 'Catégorie',
        isCategoryPlaceholder: 'ex: true'
      },
      buttons: {
        cancel: 'Annuler',
        create: 'Créer',
        update: 'Mettre à jour',
        saving: 'Enregistrement...'
      }
    },
    list: {
      columns: {
        code: 'Code',
        name: 'Nom',
        properties: 'Propriétés',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      filters: {
        code: 'Code',
        name: 'Nom'
      },
      properties: {
        leaf: 'Feuille',
        residual: 'Résiduel',
        primaryLocation: 'Localisation primaire'
      }
    }
  },
  doctor: {
    title: 'Docteurs',
    addButton: 'Ajouter un docteur',
    createTitle: 'Ajouter un nouveau docteur',
    updateTitle: 'Modifier',
    notFound: 'Docteur non trouvé',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce docteur ?',
    form: {
      sections: {
        personal: 'Informations personnelles',
        practice: 'Informations de pratique',
        contact: 'Contact',
        insurance: 'Assurances et horaires',
        additional: 'Informations additionnelles'
      },
      fields: {
        firstName: 'Prénom',
        firstNamePlaceholder: 'ex: Jean',
        lastName: 'Nom',
        lastNamePlaceholder: 'ex: Dupont',
        specialty: 'Spécialité',
        specialtyPlaceholder: 'Sélectionner une spécialité',
        licenseNumber: 'Numéro de licence',
        licenseNumberPlaceholder: 'ex: 123456789',
        practiceName: 'Nom du cabinet',
        practiceNamePlaceholder: 'ex: Cabinet médical du centre',
        address: 'Adresse',
        addressPlaceholder: 'ex: 123 rue de la Paix',
        city: 'Ville',
        cityPlaceholder: 'ex: Paris',
        state: 'État/Région',
        statePlaceholder: 'ex: Île-de-France',
        zipCode: 'Code postal',
        zipCodePlaceholder: 'ex: 75001',
        phoneNumber: 'Téléphone',
        phoneNumberPlaceholder: 'ex: 01 23 45 67 89',
        email: 'Email',
        emailPlaceholder: 'ex: docteur@exemple.com',
        website: 'Site web',
        websitePlaceholder: 'ex: https://www.cabinet-exemple.com',
        acceptsInsurance: 'Accepte les assurances',
        acceptedInsurances: 'Assurances acceptées',
        acceptedInsurancesPlaceholder: 'ex: Sécurité Sociale, Mutuelle X, Mutuelle Y...',
        officeHours: "Horaires d'ouverture",
        officeHoursPlaceholder: 'ex: Lun-Ven: 9h-18h, Sam: 9h-12h',
        rating: 'Note (1-5)',
        ratingPlaceholder: 'ex: 4',
        isPreferred: 'Docteur préféré',
        notes: 'Notes',
        notesPlaceholder: 'Notes personnelles sur ce docteur...'
      },
      buttons: {
        cancel: 'Annuler',
        create: 'Créer',
        update: 'Mettre à jour',
        saving: 'Enregistrement...'
      }
    },
    list: {
      columns: {
        fullName: 'Nom complet',
        specialty: 'Spécialité',
        email: 'Email',
        createdAt: 'Créé le',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      filters: {
        firstName: 'Prénom',
        lastName: 'Nom',
        specialty: 'Spécialité'
      }
    },
    specialties: {
      GENERAL_PRACTITIONER: 'Médecin généraliste',
      CARDIOLOGIST: 'Cardiologue',
      DERMATOLOGIST: 'Dermatologue',
      ENT_SPECIALIST: 'ORL',
      GYNECOLOGIST: 'Gynécologue',
      NEUROSURGEON: 'Neurochirurgien',
      ORTHOPEDIC_SURGEON: 'Chirurgien orthopédiste',
      PEDIATRICIAN: 'Pédiatre',
      PSYCHIATRIST: 'Psychiatre'
    }
  },
  document: {
    title: 'Documents',
    addButton: 'Ajouter un document',
    createTitle: 'Créer un nouveau document',
    updateTitle: 'Modifier',
    notFound: 'Document non trouvé',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce document ?',
    downloadFile: 'Télécharger le fichier',
    fileType: 'Type de fichier :',
    openInNewTab: 'Ouvrir le fichier dans un nouvel onglet',
    documentPreview: 'Aperçu du document',
    types: {
      INSURANCE: 'Assurance',
      PRESCRIPTION: 'Prescription',
      LAB_RESULT: 'Résultat de laboratoire',
      DISCHARGE_SUMMARY: 'Résumé de sortie',
      CONSENT_FORMS: 'Formulaires de consentement',
      MEDICAL_HISTORY: 'Antécédents médicaux',
      PROGRESS_NOTES: 'Notes de progression',
      DIAGNOSES: 'Diagnostics',
      OPERATIVE_REPORTS: 'Rapports opératoires',
      ADMISSION_NOTES: "Notes d'admission",
      ADVANCE_DIRECTIVES: 'Directives anticipées',
      CLINICAL_NOTES: 'Notes cliniques',
      FINANCIAL_INFORMATION: 'Informations financières',
      IDENTIFICATION_INFORMATION: "Informations d'identification",
      PATIENT_EOBS: 'EOB patients',
      REFERRALS: 'Orientations',
      ADMINISTRATIVE_RECORDS: 'Dossiers administratifs',
      ALLERGIES: 'Allergies',
      FAMILY_HISTORY: 'Antécédents familiaux',
      MEDICATION_RECORDS: 'Dossiers de médicaments',
      PATIENT_INFORMATION_FORM: "Formulaire d'informations patient",
      TREATMENT_HISTORY: 'Historique de traitement',
      OTHER: 'Autre'
    },
    form: {
      fields: {
        title: 'Titre',
        titlePlaceholder: 'ex : Nouveau document',
        type: 'Type',
        typePlaceholder: 'Sélectionner un type',
        documentDate: 'Date du document',
        description: 'Description',
        descriptionPlaceholder: 'Description du document...',
        file: 'Fichier'
      },
      buttons: {
        goBack: 'Retour',
        saving: 'Enregistrement...',
        create: 'Créer le document',
        update: 'Mettre à jour le document'
      }
    },
    list: {
      columns: {
        title: 'Titre',
        description: 'Description',
        type: 'Type',
        date: 'Date',
        createdAt: 'Créé le',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      filters: {
        title: 'Titre',
        type: 'Type',
        createdAt: 'Créé le'
      }
    },
    workspace: {
      subtitle:
        'Espace de fichiers pour les documents patients, exports de dispositifs, états de revue et dossiers prêts pour le portail.',
      empty: 'Aucun document ne correspond à cette vue.',
      views: {
        all: 'Tous',
        review: 'À revoir',
        shared: 'Partagés avec le patient',
        archived: 'Archivés'
      },
      sourceViews: {
        all: 'Tous les fichiers',
        clinic: 'Partagés par la clinique',
        patient: 'Ajouts patients',
        myUploads: 'Mes ajouts',
        device: 'Imports appareils'
      },
      sources: {
        clinic: 'Partagé par la clinique',
        patient: 'Ajout patient',
        device: 'Import appareil'
      },
      folders: {
        title: 'Dossiers',
        all: 'Tous les dossiers',
        clinical: 'Dossier clinique',
        clinicalDescription: 'Notes, résumés, antécédents et formulaires cliniques.',
        labs: 'Laboratoires et diagnostics',
        labsDescription: 'Résultats de laboratoire, exports de dispositifs et pièces diagnostiques.',
        medication: 'Médication',
        medicationDescription: 'Prescriptions, plans de traitement et dossiers de médicaments.',
        admin: 'Administratif',
        adminDescription: 'Assurance, consentement, identité, références et fichiers de facturation.'
      },
      status: {
        needsReview: 'À revoir',
        shareReady: 'Prêt à partager',
        filed: 'Classé'
      },
      labels: {
        searchFiles: 'Rechercher des fichiers',
        searchPlaceholder: 'Rechercher documents, sources, types...',
        sourceKey: 'Clé source',
        documentDate: 'Date du document',
        added: 'Ajouté',
        securePreview: 'Aperçu sécurisé',
        noDescription: 'Aucune description fournie.',
        selectItem: 'Sélectionnez un document pour inspecter les détails, la source et les actions.',
        root: 'Fichiers patient',
        listView: 'Vue liste',
        gridView: 'Vue grille',
        items: 'éléments',
        name: 'Nom',
        status: 'Statut',
        type: 'Type',
        date: 'Date',
        fileDetails: 'Détails du fichier',
        filePreview: 'Aperçu du fichier',
        contentType: 'Type de contenu',
        size: 'Taille',
        pendingMetadata: 'Métadonnées à compléter'
      }
    }
  },
  history: {
    title: "Historique d'accès",
    viewResource: 'Voir la ressource',
    columns: {
      user: 'Utilisateur',
      action: 'Action',
      resourceType: 'Type de ressource',
      status: 'Statut',
      dateTime: 'Date/Heure',
      actions: 'Actions'
    },
    status: {
      success: 'Succès',
      failure: 'Échec'
    },
    actions: {
      CREATE: 'Création',
      READ: 'Lecture',
      UPDATE: 'Modification',
      DELETE: 'Suppression',
      EXPORT: 'Export',
      PRINT: 'Impression',
      SHARE: 'Partage',
      LOGIN: 'Connexion',
      LOGOUT: 'Déconnexion',
      GRANT_ACCESS: "Octroi d'accès",
      REVOKE_ACCESS: "Révocation d'accès",
      OTHER: 'Autre'
    },
    resourceTypes: {
      PROFILE: 'Profil',
      DOCUMENT: 'Document',
      DIAGNOSIS: 'Diagnostic',
      APPOINTMENT: 'Rendez-vous',
      DOCTOR: 'Médecin',
      MEMBER: 'Membre',
      INVITATION: 'Invitation',
      WEARABLE_CONNECTION: 'Connexion wearable',
      WEARABLE_METRIC: 'Mesure wearable',
      OTHER: 'Autre'
    },
    filters: {
      user: 'Utilisateur',
      action: 'Action',
      resourceType: 'Type de ressource',
      status: 'Statut',
      date: 'Date'
    }
  },
  member: {
    createTitle: 'Inviter un nouveau membre',
    updateTitle: 'Modifier le membre',
    loadingError: 'Erreur lors du chargement du membre',
    invitationTitle: 'Vous avez été invité à rejoindre le profil de {firstName} {lastName}',
    invalidInvitationToken: "Ce lien d'invitation est manquant ou invalide.",
    alreadyLoggedIn: 'Vous êtes déjà connecté en tant que {name}.',
    createAccountMessage: "Créez un compte avec votre adresse email pour accepter l'invitation.",
    title: 'Membres',
    addButton: 'Inviter un membre',
    relationTypes: {
      OWNER: 'Propriétaire',
      FAMILY: 'Famille',
      FRIEND: 'Ami',
      DOCTOR: 'Médecin',
      OTHER: 'Autre'
    },
    clinicRoles: {
      ADMIN: 'Administrateur',
      DOCTOR: 'Médecin',
      NURSE: 'Infirmier',
      RECEPTIONIST: 'Réception',
      PATIENT: 'Patient',
      FINANCE: 'Finance',
      STOCK_MANAGER: 'Responsable stock',
      TECHNICIAN: 'Technicien'
    },
    accessLevels: {
      NONE: "Pas d'accès",
      READ: 'Lecture',
      WRITE: 'Écriture'
    },
    form: {
      fields: {
        email: 'Email',
        emailPlaceholder: 'exemple@email.com',
        relation: 'Relation',
        relationPlaceholder: 'Sélectionner une relation',
        clinicRole: 'Rôle clinique',
        clinicRolePlaceholder: 'Sélectionner un rôle',
        documentAccessLevel: "Niveau d'accès aux documents",
        doctorAccessLevel: "Niveau d'accès aux médecins",
        diagnosisAccessLevel: "Niveau d'accès aux diagnostics",
        appointmentAccessLevel: "Niveau d'accès aux rendez-vous",
        profileAccessLevel: "Niveau d'accès au profil",
        historyAccessLevel: "Niveau d'accès à l'historique",
        memberAccessLevel: "Niveau d'accès aux membres",
        accessLevelPlaceholder: 'Sélectionner un niveau'
      },
      buttons: {
        showAdvanced: 'Afficher les options avancées',
        hideAdvanced: 'Masquer les options avancées',
        cancel: 'Annuler',
        sending: 'Envoi en cours...',
        sendInvitation: "Envoyer l'invitation",
        update: 'Mettre à jour le membre'
      }
    },
    invitation: {
      buttons: {
        accepting: 'Acceptation en cours...',
        accept: "Accepter l'invitation",
        ignore: "Ignorer l'invitation",
        createAccount: 'Créer un compte'
      }
    },
    list: {
      columns: {
        user: 'Utilisateur',
        relation: 'Relation',
        clinicRole: 'Rôle clinique',
        addedOn: 'Ajouté le',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce membre ?',
      filters: {
        relation: 'Relation',
        clinicRole: 'Rôle clinique',
        user: 'Utilisateur',
        createdAt: 'Créé le'
      }
    }
  },
  profile: {
    createTitle: 'Ajouter un nouveau profil',
    updateTitle: 'Modifier',
    updateCurrentTitle: 'Mettre à jour votre profil',
    onboardingTitle: 'Bienvenue ! Créez votre premier profil.',
    notFound: 'Profil non trouvé',
    subtitle:
      'Veuillez fournir les informations nécessaires pour personnaliser chaque profil pour le suivi de santé et la gestion des accès.',
    title: 'Profils',
    addNewProfile: 'Ajouter un nouveau profil',
    manageProfiles: 'Gérer les profils',
    logOut: 'Se déconnecter',
    selectProfile: 'Sélectionner',
    selecting: 'Sélection...',
    view: 'Voir',
    prefixes: {
      mr: 'M. ',
      mrs: 'Mme '
    },
    form: {
      fields: {
        firstName: 'Prénom',
        firstNamePlaceholder: 'Jean',
        lastName: 'Nom',
        lastNamePlaceholder: 'Dupont',
        email: 'Adresse email',
        emailPlaceholder: 'exemple@email.com',
        dateOfBirth: 'Date de naissance',
        gender: 'Genre',
        genderPlaceholder: 'Sélectionner',
        address: 'Adresse',
        addressPlaceholder: 'Entrez votre adresse ici',
        phoneNumber: 'Numéro de téléphone',
        phoneNumberPlaceholder: '+33 1 23 45 67 89',
        notes: 'Notes',
        notesPlaceholder: 'Tapez ici...'
      },
      genderOptions: {
        male: 'Homme',
        female: 'Femme',
        other: 'Autre',
        preferNotToSay: 'Préfère ne pas dire'
      },
      buttons: {
        goBack: 'Retour',
        saving: 'Enregistrement...',
        create: 'Créer le profil',
        update: 'Mettre à jour le profil'
      }
    },
    dangerZone: {
      title: 'Zone de danger',
      description: 'Si vous souhaitez supprimer votre profil, veuillez cliquer sur le bouton ci-dessous.',
      holdInstruction: 'Maintenez le bouton pendant 3 secondes pour ouvrir la confirmation.',
      deleteButton: 'Supprimer le profil',
      confirmTitle: 'Confirmer la suppression',
      confirmDescription:
        'Êtes-vous sûr de vouloir supprimer ce profil ? Cette action est irréversible et toutes les données associées à ce profil seront définitivement perdues.',
      cancelButton: 'Annuler',
      deleting: 'Suppression...',
      deleteForever: 'Supprimer définitivement'
    }
  },
  profileDiagnosis: {
    title: 'Diagnostics',
    addButton: 'Ajouter un diagnostic',
    createTitle: 'Ajouter un nouveau diagnostic',
    updateTitle: 'Modifier le diagnostic',
    notFound: 'Diagnostic non trouvé',
    confirmDelete: 'Êtes-vous sûr de vouloir supprimer ce diagnostic ?',
    searchPlaceholder: 'Rechercher un diagnostic...',
    searchEmpty: {
      searching: 'Recherche en cours...',
      minChars: 'Tapez au moins 4 caractères pour rechercher',
      noResults: 'Aucun diagnostic trouvé.'
    },
    severities: {
      MILD: 'Léger',
      MODERATE: 'Modéré',
      SEVERE: 'Sévère',
      LIFE_THREATENING: 'Potentiellement mortel'
    },
    statuses: {
      ACTIVE: 'Actif',
      CHRONIC: 'Chronique',
      REMISSION: 'Rémission',
      CURED: 'Guéri',
      MANAGED: 'Géré',
      UNKNOWN: 'Inconnu'
    },
    form: {
      sections: {
        diagnosis: 'Diagnostic',
        general: 'Informations générales',
        dates: 'Dates importantes',
        medical: 'Informations médicales'
      },
      fields: {
        diagnosis: 'Diagnostic',
        severity: 'Sévérité',
        severityPlaceholder: 'Sélectionner une sévérité',
        status: 'Statut',
        statusPlaceholder: 'Sélectionner un statut',
        firstObserved: 'Première observation',
        lastOccurrence: 'Dernière occurrence',
        diagnosedBy: 'Diagnostiqué par',
        diagnosedByPlaceholder: 'ex : Dr. Martin Dupont',
        personalSymptoms: 'Symptômes personnels',
        personalSymptomsPlaceholder: 'Décrivez vos symptômes personnels...',
        personalTriggers: 'Déclencheurs personnels',
        personalTriggersPlaceholder: 'Décrivez les facteurs qui déclenchent vos symptômes...',
        treatment: 'Traitement',
        treatmentPlaceholder: 'Décrivez le traitement en cours...',
        notes: 'Notes',
        notesPlaceholder: 'Notes additionnelles...'
      },
      buttons: {
        cancel: 'Annuler',
        saving: 'Enregistrement...',
        create: 'Créer',
        update: 'Mettre à jour'
      }
    },
    list: {
      columns: {
        diagnosis: 'Diagnostic',
        severity: 'Sévérité',
        status: 'Statut',
        createdAt: 'Créé le',
        actions: 'Actions'
      },
      actions: {
        edit: 'Modifier',
        delete: 'Supprimer'
      },
      filters: {
        severity: 'Sévérité',
        status: 'Statut',
        active: 'Actif',
        diagnosedBy: 'Diagnostiqué par',
        firstObserved: 'Première observation'
      },
      activeOptions: {
        yes: 'Oui',
        no: 'Non'
      },
      diagnosisInfo: {
        number: 'Diagnostic #',
        by: 'Par :'
      }
    }
  }
} as const;
