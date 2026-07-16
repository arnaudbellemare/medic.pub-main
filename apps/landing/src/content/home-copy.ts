export type HomeCopy = {
  metadata: { title: string; description: string };
  accessibility: {
    homepage: string;
    brandHome: string;
    productLines: string;
    coordinates: string;
    humanCare: string;
    patientPhoto: string;
    staffPhoto: string;
    gap: string;
    gapSignals: string;
    gapOutcomes: string;
    commitment: string;
    proof: string;
    demoPath: string;
    footer: string;
    advisorPortrait: string;
    languageSwitcher: string;
  };
  navigation: { login: string; createAccount: string; openDemo: string; continueToLogin: string };
  hero: { lead: string; lineOne: string; lineTwo: string; announcement: string; description: string };
  products: {
    kicker: string;
    title: string;
    lines: Array<{ name: string; eyebrow: string; title: string; detail: string; metric: string }>;
  };
  coordinates: {
    kicker: string;
    title: string;
    showMore: string;
    showLess: string;
    items: Array<{ title: string; detail: string }>;
  };
  human: {
    kicker: string;
    title: string;
    patientLabel: string;
    patientDetail: string;
    staffLabel: string;
    staffDetail: string;
  };
  gap: {
    kicker: string;
    title: string;
    introduction: string;
    liveMap: string;
    now: string;
    panelTitle: string;
    panelDetail: string;
    nodeLabels: string[];
    signals: Array<[string, string, string]>;
    outcomes: string[];
  };
  commitment: {
    title: string;
    patientsLabel: string;
    patientsDetail: string;
    providersLabel: string;
    providersDetail: string;
  };
  advisors: {
    kicker: string;
    title: string;
    roles: string[];
  };
  proof: { kicker: string; title: string; points: Array<[string, string]> };
  final: { kicker: string; title: string; path: string[] };
  footer: { rights: string };
};

const en: HomeCopy = {
  metadata: {
    title: 'Medic.pub | Hospital Operating Layer',
    description: 'Coordinate admissions, clinical handoffs, billing, insurance, ERP sync, and patient access in one hospital operations layer.'
  },
  accessibility: {
    homepage: 'Medic.pub homepage', brandHome: 'Medic.pub home', productLines: 'Product lines',
    coordinates: 'What Medic.pub coordinates', humanCare: 'Human care layer',
    patientPhoto: 'A care coordinator reviewing information on a tablet with a patient and family member',
    staffPhoto: 'A hospital operations manager and clinician reviewing handoff information together',
    gap: 'Hospital operations gap', gapSignals: 'Fragmented handoff examples', gapOutcomes: 'Medic.pub handoff outcomes',
    commitment: 'Medic.pub commitment', proof: 'Implementation proof', demoPath: 'Demo workspace path',
    footer: 'Footer', advisorPortrait: 'portrait', languageSwitcher: 'Language'
  },
  navigation: { login: 'Login', createAccount: 'Create account', openDemo: 'Open demo', continueToLogin: 'Continue to login' },
  hero: {
    lead: 'The operating layer for', lineOne: 'hospital', lineTwo: 'management',
    announcement: 'New: multi-role hospital operations layer for clinical, finance, and patient access.',
    description: 'Medic.pub helps teams coordinate the high-stakes admissions, clinical handoffs, billing, insurance, ERP sync, and patient access that hospitals depend on.'
  },
  products: {
    kicker: 'Product lines', title: 'Pick the environment your team works in',
    lines: [
      { name: 'Hospitals', eyebrow: 'Hospital operating layer', title: 'Admissions, clinical work, beds, and departments in one command layer.', detail: 'Medic.pub coordinates patient identity, ADT movement, consultations, documents, labs, imaging references, stock, pharmacy, and role-based staff work.', metric: '54 modules' },
      { name: 'Patients', eyebrow: 'Patient-facing care', title: 'Portal access for bills, records, messages, devices, and audit history.', detail: 'Patients and families can see only what they are allowed to access while the hospital keeps every permission, share, and review traceable.', metric: 'Portal ready' },
      { name: 'Finance', eyebrow: 'Revenue cycle', title: 'Billing, insurance, TPA claims, Odoo references, and sync retries.', detail: 'Finance teams can follow invoice state, claim packages, rejection reasons, resubmissions, payment references, and ERP reconciliation evidence.', metric: 'Odoo-first' }
    ]
  },
  coordinates: {
    kicker: 'What Medic.pub coordinates', title: 'One operating map for clinical, financial, and patient work.', showMore: 'Show more', showLess: 'Show less',
    items: [
      { title: 'Admissions', detail: 'Identity, visit number, waiting room, kiosk, bed pressure' },
      { title: 'Clinical inbox', detail: 'Documents, consult prep, specialty forms, staff routing' },
      { title: 'Billing', detail: 'Patient bills, invoices, tariffs, payment status' },
      { title: 'TPA + insurance', detail: 'Eligibility, pre-auth, claim package, reimbursement' },
      { title: 'ERP sync', detail: 'Odoo handoff, retry queue, failure reason, reconciliation' },
      { title: 'Operations', detail: 'Stock, purchasing, biomedical, nutrition, sterilization' },
      { title: 'Patient portal', detail: 'Messages, wearable signals, access log, shared documents' },
      { title: 'Governance', detail: 'Quality, incidents, protocols, audit trail, permissions' }
    ]
  },
  human: {
    kicker: 'Human care layer', title: 'Built around the people actually moving care forward',
    patientLabel: 'Patient access', patientDetail: 'Records, bills, messages, and wearable signals shown with clear permission boundaries.',
    staffLabel: 'Staff coordination', staffDetail: 'Admissions, clinical work, finance, and operations kept in one shared context.'
  },
  gap: {
    kicker: 'The gap', title: 'Hospital teams lose whole days to fragmented handoffs',
    introduction: 'Every delay usually starts as a small missing context: who owns it, what record matters, and what risk is waiting.',
    liveMap: 'Live handoff map', now: 'Now', panelTitle: 'Handoffs are where hospital operations break down',
    panelDetail: 'Medic.pub shows the next task, owner, and risk across admissions, care, billing, insurance, and operations.',
    nodeLabels: ['Admissions', 'Clinical inbox', 'Billing', 'Patient portal', 'TPA + insurance', 'ERP sync', 'Operations', 'Governance'],
    signals: [['Admissions', 'No single owner', '12 open'], ['Clinical', 'Record waiting', '4 escalations'], ['Finance', 'Coverage risk', '7 claims']],
    outcomes: ['Task owner', 'Shared record', 'Visible risk']
  },
  commitment: {
    title: 'Built for safer clinical moments and cleaner hospital operations',
    patientsLabel: 'To patients', patientsDetail: 'Transparent access without exposing what they should not see.',
    providersLabel: 'To healthcare providers', providersDetail: 'Fewer systems to check before acting, reviewing, billing, or proving what happened.'
  },
  advisors: {
    kicker: 'Advisors', title: 'Guided by healthcare operators',
    roles: [
      'Former hospital network CEO, acute-care operations and governance advisor',
      'Revenue-cycle operator, insurance claims and ERP transformation lead',
      'Nursing systems leader for patient access, staffing, and clinical handoffs',
      'Emergency medicine advisor for triage, throughput, and care escalation',
      'Medication safety, pharmacy operations, and stock-control specialist',
      'Hospital data architect for interoperability, audit trails, and reporting'
    ]
  },
  proof: {
    kicker: 'Implementation proof', title: 'Designed for real rollout constraints',
    points: [['Role matrix', 'Doctor, nurse, manager, admin, waiting room, kiosk'], ['Mobile + desktop', 'Bottom-tab style mobile access and dense staff views'], ['Canada experience', 'Clinical workspace patterns ready for Canadian rollout'], ['Algeria mapping', 'Odoo-first HIS/ERP path, TPA workflow, facility setup']]
  },
  final: { kicker: 'Ready to see the workspace?', title: 'Walk through admissions, clinical records, billing, claims, and patient portal access.', path: ['Admissions intake', 'Clinical record', 'Coverage + claims', 'Patient portal'] },
  footer: { rights: 'All rights reserved.' }
};

const fr: HomeCopy = {
  metadata: {
    title: 'Medic.pub | Plateforme opérationnelle hospitalière',
    description: "Coordonnez les admissions, les transmissions cliniques, la facturation, l’assurance, la synchronisation ERP et l’accès patient dans une seule plateforme hospitalière."
  },
  accessibility: {
    homepage: "Page d’accueil de Medic.pub", brandHome: "Accueil de Medic.pub", productLines: 'Gammes de produits',
    coordinates: 'Ce que Medic.pub coordonne', humanCare: 'Dimension humaine des soins',
    patientPhoto: "Une coordinatrice de soins consulte des informations sur une tablette avec un patient et un membre de sa famille",
    staffPhoto: "Un responsable des opérations hospitalières et une clinicienne examinent ensemble les informations de transmission",
    gap: 'Ruptures dans les opérations hospitalières', gapSignals: 'Exemples de transmissions fragmentées', gapOutcomes: 'Résultats des transmissions avec Medic.pub',
    commitment: 'Engagement de Medic.pub', proof: 'Preuves de mise en œuvre', demoPath: 'Parcours de démonstration',
    footer: 'Pied de page', advisorPortrait: 'portrait', languageSwitcher: 'Langue'
  },
  navigation: { login: 'Se connecter', createAccount: 'Créer un compte', openDemo: 'Ouvrir la démo', continueToLogin: 'Continuer vers la connexion' },
  hero: {
    lead: 'La plateforme opérationnelle pour la', lineOne: 'gestion', lineTwo: 'hospitalière',
    announcement: "Nouveau : une plateforme hospitalière multirôle pour les soins, les finances et l’accès patient.",
    description: "Medic.pub aide les équipes à coordonner les admissions, les transmissions cliniques, la facturation, l’assurance, la synchronisation ERP et l’accès patient dont dépend l’hôpital."
  },
  products: {
    kicker: 'Gammes de produits', title: "Choisissez l’environnement de travail de votre équipe",
    lines: [
      { name: 'Hôpitaux', eyebrow: 'Plateforme opérationnelle hospitalière', title: 'Admissions, activités cliniques, lits et services dans un même poste de commandement.', detail: "Medic.pub coordonne l’identité patient, les mouvements ADT, les consultations, les documents, les laboratoires, les références d’imagerie, les stocks, la pharmacie et le travail du personnel selon les rôles.", metric: '54 modules' },
      { name: 'Patients', eyebrow: 'Soins côté patient', title: "Un portail pour les factures, dossiers, messages, appareils et journaux d’accès.", detail: "Les patients et leurs proches ne voient que les informations auxquelles ils sont autorisés à accéder, tandis que l’hôpital conserve la traçabilité de chaque permission, partage et révision.", metric: 'Portail prêt' },
      { name: 'Finances', eyebrow: 'Cycle des revenus', title: 'Facturation, assurance, demandes TPA, références Odoo et reprises de synchronisation.', detail: "Les équipes financières suivent l’état des factures, les dossiers de réclamation, les motifs de rejet, les resoumissions, les références de paiement et les preuves de rapprochement ERP.", metric: 'Priorité à Odoo' }
    ]
  },
  coordinates: {
    kicker: 'Ce que Medic.pub coordonne', title: 'Une seule carte opérationnelle pour les soins, les finances et le parcours patient.', showMore: 'Afficher plus', showLess: 'Afficher moins',
    items: [
      { title: 'Admissions', detail: "Identité, numéro de séjour, salle d’attente, borne, pression sur les lits" },
      { title: 'Boîte clinique', detail: 'Documents, préparation des consultations, formulaires spécialisés, orientation du personnel' },
      { title: 'Facturation', detail: 'Factures patient, factures établissement, tarifs, état des paiements' },
      { title: 'TPA et assurance', detail: 'Admissibilité, autorisation préalable, dossier de réclamation, remboursement' },
      { title: 'Synchronisation ERP', detail: 'Transfert Odoo, file de reprise, motif d’échec, rapprochement' },
      { title: 'Opérations', detail: 'Stocks, achats, biomédical, nutrition, stérilisation' },
      { title: 'Portail patient', detail: 'Messages, données des objets connectés, journal des accès, documents partagés' },
      { title: 'Gouvernance', detail: 'Qualité, incidents, protocoles, piste d’audit, autorisations' }
    ]
  },
  human: {
    kicker: 'Dimension humaine des soins', title: 'Conçue autour des personnes qui font réellement avancer les soins',
    patientLabel: 'Accès patient', patientDetail: 'Dossiers, factures, messages et données des objets connectés présentés avec des limites d’accès claires.',
    staffLabel: 'Coordination du personnel', staffDetail: 'Admissions, activités cliniques, finances et opérations réunies dans un contexte partagé.'
  },
  gap: {
    kicker: 'Le problème', title: 'Les équipes hospitalières perdent des journées entières à cause de transmissions fragmentées',
    introduction: "Chaque retard commence souvent par un petit manque de contexte : qui en est responsable, quel dossier compte et quel risque est en attente.",
    liveMap: 'Carte des transmissions en direct', now: 'Maintenant', panelTitle: 'Les transmissions sont le point de rupture des opérations hospitalières',
    panelDetail: "Medic.pub montre la prochaine tâche, son responsable et le risque associé dans les admissions, les soins, la facturation, l’assurance et les opérations.",
    nodeLabels: ['Admissions', 'Boîte clinique', 'Facturation', 'Portail patient', 'TPA et assurance', 'Synchronisation ERP', 'Opérations', 'Gouvernance'],
    signals: [['Admissions', 'Aucun responsable unique', '12 ouvertes'], ['Clinique', 'Dossier en attente', '4 escalades'], ['Finances', 'Risque de couverture', '7 réclamations']],
    outcomes: ['Responsable désigné', 'Dossier partagé', 'Risque visible']
  },
  commitment: {
    title: 'Conçue pour des moments cliniques plus sûrs et des opérations hospitalières plus fluides',
    patientsLabel: 'Pour les patients', patientsDetail: "Un accès transparent sans exposer ce qu’ils ne doivent pas voir.",
    providersLabel: 'Pour les équipes de soins', providersDetail: 'Moins de systèmes à consulter pour agir, réviser, facturer et documenter les soins.'
  },
  advisors: {
    kicker: 'Conseillers', title: 'Guidée par des spécialistes des opérations de santé',
    roles: [
      "Ancien directeur général d’un réseau hospitalier, conseiller en soins aigus et gouvernance",
      "Spécialiste du cycle des revenus, des réclamations d’assurance et de la transformation ERP",
      "Responsable des systèmes infirmiers, de l’accès patient, des effectifs et des transmissions cliniques",
      "Conseillère en médecine d’urgence, triage, fluidité des parcours et escalade des soins",
      "Spécialiste de la sécurité médicamenteuse, des opérations pharmaceutiques et du contrôle des stocks",
      "Architecte des données hospitalières, de l’interopérabilité, des pistes d’audit et de la production de rapports"
    ]
  },
  proof: {
    kicker: 'Preuves de mise en œuvre', title: 'Pensée pour les contraintes réelles de déploiement',
    points: [['Matrice des rôles', "Médecin, infirmier, gestionnaire, administrateur, salle d’attente, borne"], ['Mobile et ordinateur', 'Navigation mobile par onglets et vues denses pour le personnel'], ['Expérience canadienne', 'Modèles d’espace clinique prêts pour un déploiement au Canada'], ['Adaptation à l’Algérie', 'Parcours SIH/ERP axé sur Odoo, processus TPA et configuration des établissements']]
  },
  final: { kicker: "Prêt à découvrir l’espace de travail ?", title: "Parcourez les admissions, les dossiers cliniques, la facturation, les réclamations et l’accès au portail patient.", path: ["Accueil des admissions", 'Dossier clinique', 'Couverture et réclamations', 'Portail patient'] },
  footer: { rights: 'Tous droits réservés.' }
};

export const getHomeCopy = (locale: string): HomeCopy => locale === 'fr' ? fr : en;
