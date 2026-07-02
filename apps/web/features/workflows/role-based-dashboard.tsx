'use client';

import { cn } from '@repo/ui/lib/utils';
import { useCurrentMember } from '../member/use-current-member';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bed,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Droplet,
  FileText,
  FlaskConical,
  HeartPulse,
  Home,
  Link2,
  Package,
  Pill,
  Plus,
  Radio,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  Syringe,
  Users,
  Utensils,
  Watch
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Role = 'patient' | 'doctor' | 'nurse' | 'manager' | 'admin';
type ViewMode = 'desktop' | 'mobile';
type Tone = 'blue' | 'teal' | 'yellow' | 'red';

type NavItem = {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  count?: string;
  tone?: Tone;
};

type NavSection = {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

type Metric = {
  label: string;
  value: string;
  detail?: string;
  tone: Tone;
};

const roles: { id: Role; label: string; icon: LucideIcon; user: string; initials: string }[] = [
  { id: 'patient', label: 'Patient', icon: Users, user: 'Yasmine Haddad', initials: 'YH' },
  { id: 'doctor', label: 'Médecin', icon: Stethoscope, user: 'Dr. Benali', initials: 'DB' },
  { id: 'nurse', label: 'Infirmier', icon: HeartPulse, user: 'Inf. Larbi', initials: 'NL' },
  { id: 'manager', label: 'Gestionnaire', icon: Building2, user: 'M. Ouali', initials: 'MC' },
  { id: 'admin', label: 'Administrateur', icon: ShieldCheck, user: 'Admin Système', initials: 'AS' }
];

const roleFromClinicRole = (clinicRole?: string | null): Role => {
  if (clinicRole === 'PATIENT') return 'patient';
  if (clinicRole === 'DOCTOR') return 'doctor';
  if (clinicRole === 'NURSE') return 'nurse';
  if (clinicRole === 'ADMIN' || clinicRole === 'TECHNICIAN') return 'admin';
  if (clinicRole === 'FINANCE' || clinicRole === 'STOCK_MANAGER' || clinicRole === 'RECEPTIONIST') return 'manager';
  return 'doctor';
};

const toneClasses: Record<Tone, { line: string; text: string; soft: string; fill: string }> = {
  blue: {
    line: 'bg-[#2f4697]',
    text: 'text-[#2f4697]',
    soft: 'bg-[#2f4697]/10',
    fill: 'bg-[#2f4697]'
  },
  teal: {
    line: 'bg-primary',
    text: 'text-primary',
    soft: 'bg-primary/12',
    fill: 'bg-primary'
  },
  yellow: {
    line: 'bg-[#f1c232]',
    text: 'text-[#c18a00]',
    soft: 'bg-[#f1c232]/15',
    fill: 'bg-[#f1c232]'
  },
  red: {
    line: 'bg-[#e05260]',
    text: 'text-[#c74754]',
    soft: 'bg-[#e05260]/10',
    fill: 'bg-[#e05260]'
  }
};

const navByRole: Record<Role, NavSection[]> = {
  patient: [
    {
      label: 'PORTAIL PATIENT',
      icon: Home,
      items: [
        { label: 'Accueil', icon: Home, active: true },
        { label: 'Mon dossier', icon: FileText },
        { label: 'Mes rendez-vous', icon: CalendarDays, count: '1', tone: 'yellow' },
        { label: 'Mes résultats', icon: FlaskConical },
        { label: 'Mes ordonnances', icon: Pill },
        { label: 'Mes documents', icon: ClipboardList },
        { label: 'Objets connectés', icon: Watch },
        { label: 'Partage sécurisé', icon: Link2 },
        { label: "Journal d'accès", icon: ShieldCheck },
        { label: 'Ma famille', icon: Users },
        { label: 'Mes factures', icon: ReceiptText },
        { label: 'Messages', icon: Bell, count: '2', tone: 'yellow' }
      ]
    }
  ],
  doctor: [
    {
      label: 'CLINIQUE',
      icon: HeartPulse,
      items: [
        { label: 'Tableau de bord', icon: BarChart3, active: true },
        { label: 'Dossiers patients', icon: FileText },
        { label: 'Consultations', icon: Stethoscope },
        { label: 'Séances / traitements', icon: Activity },
        { label: 'Prescriptions', icon: Pill },
        { label: 'Laboratoire', icon: FlaskConical },
        { label: 'Radiologie / PACS', icon: Radio },
        { label: 'Constantes & monitoring', icon: HeartPulse }
      ]
    },
    {
      label: 'FLUX PATIENT',
      icon: Activity,
      items: [
        { label: 'Admissions / ADT', icon: ClipboardList },
        { label: 'Gestion des lits', icon: Bed, count: '2', tone: 'red' },
        { label: 'Rendez-vous', icon: CalendarDays, count: '3', tone: 'yellow' },
        { label: 'Urgences / Triage', icon: AlertCircle, count: '!', tone: 'red' },
        { label: 'Bloc opératoire', icon: Activity },
        { label: 'Sorties', icon: FileText }
      ]
    },
    {
      label: 'SERVICES AUXILIAIRES',
      icon: Droplet,
      items: [
        { label: 'Pharmacie', icon: Pill },
        { label: 'Banque de sang', icon: Droplet },
        { label: 'Nutrition / Repas', icon: Utensils },
        { label: 'Équipements biomédicaux', icon: Package }
      ]
    },
    {
      label: 'ANALYSE & GOUVERNANCE',
      icon: BarChart3,
      items: [
        { label: 'Tableaux de bord & stats', icon: BarChart3 },
        { label: 'Surveillance épidémiologique', icon: Activity },
        { label: 'Qualité & incidents', icon: ClipboardList }
      ]
    }
  ],
  nurse: [
    {
      label: 'FLUX PATIENT',
      icon: Activity,
      items: [
        { label: 'Admissions / ADT', icon: ClipboardList },
        { label: 'Gestion des lits', icon: Bed, count: '2', tone: 'red' },
        { label: 'Rendez-vous', icon: CalendarDays, count: '3', tone: 'yellow' },
        { label: 'Urgences / Triage', icon: AlertCircle, count: '!', tone: 'red' },
        { label: 'Sorties', icon: FileText }
      ]
    },
    {
      label: 'SERVICES AUXILIAIRES',
      icon: Droplet,
      items: [
        { label: 'Pharmacie', icon: Pill },
        { label: 'Stérilisation', icon: Syringe },
        { label: 'Banque de sang', icon: Droplet },
        { label: 'Nutrition / Repas', icon: Utensils },
        { label: 'Équipements biomédicaux', icon: Package }
      ]
    },
    {
      label: 'ANALYSE & GOUVERNANCE',
      icon: BarChart3,
      items: [{ label: 'Qualité & incidents', icon: ClipboardList }]
    }
  ],
  manager: [
    {
      label: 'ADMINISTRATION',
      icon: Building2,
      items: [
        { label: 'Facturation', icon: ReceiptText },
        { label: 'Assurance / Remboursement', icon: ShieldCheck },
        { label: 'Inventaire / Stocks', icon: Package, count: '!', tone: 'red' },
        { label: 'RH & Paie', icon: Users },
        { label: 'Achats', icon: Package }
      ]
    },
    {
      label: 'ANALYSE & GOUVERNANCE',
      icon: BarChart3,
      items: [
        { label: 'Tableaux de bord & stats', icon: BarChart3, active: true },
        { label: 'Surveillance épidémiologique', icon: Activity },
        { label: 'Qualité & incidents', icon: ClipboardList },
        { label: "Journaux d'audit", icon: ShieldCheck },
        { label: 'Multi-établissements', icon: Building2 }
      ]
    }
  ],
  admin: [
    {
      label: 'CONFIGURATION',
      icon: ShieldCheck,
      items: [
        { label: 'Rôles & permissions', icon: ShieldCheck },
        { label: 'Formulaires / Protocoles', icon: ClipboardList },
        { label: 'Intégrations', icon: Link2, active: true },
        { label: 'Configuration établissement', icon: Building2 }
      ]
    },
    {
      label: 'ANALYSE & GOUVERNANCE',
      icon: BarChart3,
      items: [
        { label: 'Tableaux de bord & stats', icon: BarChart3 },
        { label: 'Surveillance épidémiologique', icon: Activity },
        { label: 'Qualité & incidents', icon: ClipboardList },
        { label: "Journaux d'audit", icon: ShieldCheck },
        { label: 'Multi-établissements', icon: Building2 }
      ]
    }
  ]
};

const metricsByRole: Record<Role, Metric[]> = {
  patient: [
    { label: 'Score Santé', value: '78/100', detail: 'Basé sur Apple Watch et dossier', tone: 'teal' },
    { label: 'Prochain rendez-vous', value: '10:30', detail: 'Dr. Benali · Cardio', tone: 'blue' },
    { label: 'Documents récents', value: '6', detail: 'OCR + IA classés', tone: 'teal' },
    { label: 'Messages', value: '2', detail: 'Nouveaux', tone: 'yellow' }
  ],
  doctor: [
    { label: "Mes patients aujourd'hui", value: '8', detail: '3 services', tone: 'blue' },
    { label: 'Alertes critiques', value: '3', detail: 'INR · Sepsis · SCA', tone: 'red' },
    { label: 'Résultats à valider', value: '6', detail: 'Laboratoire', tone: 'yellow' },
    { label: 'Séances en cours', value: '2', detail: 'Dialyse · Chimio', tone: 'teal' }
  ],
  nurse: [
    { label: 'Patients du service', value: '24', detail: '2e — Chirurgie', tone: 'blue' },
    { label: 'Médications à donner', value: '17', detail: '5 en retard', tone: 'yellow' },
    { label: 'Constantes à prendre', value: '9', detail: 'Priorité matin', tone: 'red' },
    { label: 'Transmissions faites', value: '12', detail: 'Équipe nuit', tone: 'teal' }
  ],
  manager: [
    { label: 'Facturé ce mois', value: '14M DA', detail: '+ 8 %', tone: 'teal' },
    { label: "Taux d'occupation", value: '77 %', detail: '224/300 lits', tone: 'blue' },
    { label: 'Personnel présent', value: '574/620', detail: '28 congés', tone: 'yellow' },
    { label: 'Alertes stock', value: '3', detail: '2 commandes urgentes', tone: 'red' }
  ],
  admin: [
    { label: 'Connexions actives', value: '4', detail: 'ERP · PACS · LAB · MCP', tone: 'teal' },
    { label: 'En configuration', value: '1', detail: 'Stérilisation', tone: 'yellow' },
    { label: 'Protocoles publiés', value: '32', detail: 'Dernière révision', tone: 'blue' },
    { label: 'Audit accès', value: '100 %', detail: 'Journal activé', tone: 'teal' }
  ]
};

export const RoleBasedDashboard = () => {
  const currentMemberQuery = useCurrentMember();
  const loggedRole = roleFromClinicRole(currentMemberQuery.data?.clinicRole);
  const [activeRole, setActiveRole] = useState<Role>(loggedRole);
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');
  const activeUser = roles.find((role) => role.id === activeRole) ?? roles[1]!;
  const pageTitle = useMemo(() => {
    if (activeRole === 'patient') return 'Accueil';
    if (activeRole === 'admin') return 'Intégrations';
    if (activeRole === 'manager') return 'Tableau de bord';
    if (activeRole === 'nurse') return 'Tableau de bord';
    return 'Tableau de bord';
  }, [activeRole]);
  const roleDescription = `${activeUser.label} · accès ${navByRole[activeRole].reduce(
    (total, section) => total + section.items.length,
    0
  )} modules`;

  useEffect(() => {
    if (currentMemberQuery.data?.clinicRole) {
      setActiveRole(roleFromClinicRole(currentMemberQuery.data.clinicRole));
    }
  }, [currentMemberQuery.data?.clinicRole]);

  return (
    <section className='hospital-console' aria-label='Console hospitalière par rôle'>
      <div className='hospital-console__modebar' role='group' aria-label='Mode d’affichage'>
        <button
          className={cn('hospital-console__mode', viewMode === 'desktop' && 'hospital-console__mode--active')}
          type='button'
          aria-pressed={viewMode === 'desktop'}
          onClick={() => setViewMode('desktop')}
        >
          <span aria-hidden='true'>▣</span>
          Bureau — Sidebar par domaines
        </button>
        <button
          className={cn('hospital-console__mode', viewMode === 'mobile' && 'hospital-console__mode--active')}
          type='button'
          aria-pressed={viewMode === 'mobile'}
          onClick={() => setViewMode('mobile')}
        >
          <span aria-hidden='true'>▯</span>
          Mobile — Hub d’apps
        </button>
      </div>

      <div className='hospital-console__rolebar' role='group' aria-label='Rôle actif'>
        <span className='hospital-console__rolelabel'>RÔLE :</span>
        {roles.map((role) => (
          <button
            key={role.id}
            type='button'
            onClick={() => setActiveRole(role.id)}
            aria-pressed={activeRole === role.id}
            aria-label={`Afficher la vue ${role.label}`}
            className={cn('hospital-console__role', activeRole === role.id && 'hospital-console__role--active')}
          >
            <role.icon aria-hidden='true' className='size-4' />
            {role.label}
          </button>
        ))}
      </div>

      <div className='hospital-console__brandbar'>
        <div className='hospital-console__brandmark'>
          <Building2 aria-hidden='true' className='size-5' />
        </div>
        <div className='hospital-console__brand'>ALGERIAN QATARI GERMAN HOSPITAL</div>
        <div className='hospital-console__account'>
          <span className='hospital-console__locale'>FR</span>
          <span>EN</span>
          <Bell aria-hidden='true' className='size-5' />
          <span className='hospital-console__profile'>
            <span>{activeUser.initials}</span>
            {activeUser.user}
          </span>
        </div>
      </div>

      {viewMode === 'mobile' ? (
        <MobileHub role={activeRole} user={activeUser} description={roleDescription} />
      ) : (
      <div className='hospital-console__shell'>
        <aside className='hospital-console__sidebar'>
          <div className='hospital-console__facility'>
            <span>{activeUser.initials}</span>
            <strong>{activeRole === 'patient' ? 'Portail Patient' : 'Algerian Qatari German Hospital'}</strong>
          </div>
          {navByRole[activeRole].map((section) => (
            <div key={section.label} className='hospital-console__navsection'>
              <div className='hospital-console__navtitle'>
                <section.icon aria-hidden='true' className='size-4' />
                {section.label}
              </div>
              <div className='hospital-console__navitems'>
                {section.items.map((item) => (
                  <button
                    key={item.label}
                    type='button'
                    className={cn('hospital-console__navitem', item.active && 'hospital-console__navitem--active')}
                  >
                    <item.icon aria-hidden='true' className='size-4' />
                    <span>{item.label}</span>
                    {item.count ? (
                      <span className={cn('hospital-console__count', item.tone && toneClasses[item.tone].text)}>
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>

        <main className='hospital-console__main'>
          <div className='hospital-console__crumb'>{pageTitle}</div>
          <div className='hospital-console__heading'>
            <h1>{activeRole === 'patient' && pageTitle === 'Accueil' ? 'Bonjour, Yasmine' : pageTitle}</h1>
            {activeRole === 'patient' ? (
              <button className='hospital-console__upload' type='button'>
                <FileText aria-hidden='true' className='size-4' />
                Depuis mon téléphone
              </button>
            ) : null}
          </div>

          {activeRole === 'patient' ? <PatientHero /> : null}
          <MetricStrip metrics={metricsByRole[activeRole]} />
          <RoleContent role={activeRole} />
        </main>
      </div>
      )}
    </section>
  );
};

const MobileHub = ({
  role,
  user,
  description
}: {
  role: Role;
  user: (typeof roles)[number];
  description: string;
}) => {
  const sections = navByRole[role];

  return (
    <main className='hospital-console__mobilehub' aria-label={`Hub mobile ${user.label}`}>
      <header className='hospital-console__mobilecard'>
        <div className='hospital-console__mobiletop'>
          <span className='hospital-console__brandmark hospital-console__brandmark--mobile'>
            <Building2 aria-hidden='true' className='size-5' />
          </span>
          <strong>AQGH</strong>
          <span className='hospital-console__mobileactions'>
            <Bell aria-hidden='true' className='size-5' />
            <span>{user.initials}</span>
          </span>
        </div>
        <h1>Bonjour, {user.user}</h1>
        <p>Algerian Qatari German Hospital · 1 juin 2025</p>
      </header>

      <label className='hospital-console__mobilesearch'>
        <span className='sr-only'>Rechercher un module</span>
        <span aria-hidden='true'>⌕</span>
        <input type='search' placeholder='Rechercher un module...' />
      </label>

      <div className='hospital-console__accessnote' role='status'>
        <CheckCircle2 aria-hidden='true' className='size-4' />
        {description}
      </div>

      {sections.map((section) => (
        <section key={section.label} className='hospital-console__hubsection' aria-labelledby={`hub-${section.label}`}>
          <h2 id={`hub-${section.label}`}>
            <section.icon aria-hidden='true' className='size-4' />
            {section.label}
          </h2>
          <div className='hospital-console__appgrid'>
            {section.items.map((item) => (
              <button key={item.label} type='button' className='hospital-console__appbutton'>
                <span className={cn('hospital-console__appicon', item.tone ? toneClasses[item.tone].text : 'text-[#2f4697]')}>
                  <item.icon aria-hidden='true' className='size-6' />
                  {item.count ? <em>{item.count}</em> : null}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
};

const MetricStrip = ({ metrics }: { metrics: Metric[] }) => (
  <div className='hospital-console__metrics'>
    {metrics.map((metric) => (
      <article key={metric.label} className='hospital-console__metric'>
        <div className={cn('hospital-console__metricline', toneClasses[metric.tone].line)} />
        <div className='hospital-console__metriclabel'>{metric.label}</div>
        <div className='hospital-console__metricvalue'>{metric.value}</div>
        {metric.detail ? <div className={cn('hospital-console__metricdetail', toneClasses[metric.tone].text)}>{metric.detail}</div> : null}
      </article>
    ))}
  </div>
);

const PatientHero = () => (
  <div className='hospital-console__patienthero'>
    <h2>Mon dossier médical</h2>
    <p>Yasmine Haddad · IPP-00512 · 34 ans · F · Groupe O+ · Médecin traitant : Dr. Benali</p>
  </div>
);

const RoleContent = ({ role }: { role: Role }) => {
  if (role === 'patient') return <PatientContent />;
  if (role === 'nurse') return <NurseContent />;
  if (role === 'manager') return <ManagerContent />;
  if (role === 'admin') return <AdminContent />;
  return <DoctorContent />;
};

const DoctorContent = () => (
  <div className='hospital-console__twocol'>
    <section>
      <SectionTitle icon={CalendarDays} title='Planning du jour' suffix='8 patients' />
      <DataRows
        rows={[
          ['08:30', 'Fatima Hadj', 'Cardiologie — Suivi HTA', 'Confirmé'],
          ['09:15', 'Karim Bouzid', 'Néphrologie — Dialyse', 'Séance'],
          ['10:00', 'Amina Saïdi', 'Oncologie — Chimio C3', 'En cours'],
          ['11:30', 'Réda Amrani', 'Chirurgie — Cholécystectomie', 'Reporté INR']
        ]}
      />
    </section>
    <section>
      <SectionTitle icon={AlertCircle} title='Alertes cliniques' />
      <AlertRows
        rows={[
          ['Réda Amrani — INR 3.8', 'Bloc reporté · vitamine K administrée', 'red'],
          ['Nadia Kaci — SpO₂ 91 %', 'Réa 04 · noradrénaline en cours', 'red'],
          ['Youcef Brahimi — Troponine 0.9', 'Sus-décalage ST V2-V4 · cardiologue appelé', 'red'],
          ['Karim Bouzid — K+ 5.4', 'Contrôle vendredi après dialyse', 'yellow']
        ]}
      />
    </section>
  </div>
);

const NurseContent = () => (
  <div className='hospital-console__twocol'>
    <section>
      <SectionTitle icon={ClipboardList} title='Tâches de soins — matin' />
      <DataRows
        rows={[
          ['09:00', 'Réda Amrani — 212', 'Vitamine K IV · contrôle INR à 14h', 'Prioritaire'],
          ['09:30', 'Fatima Hadj — 204', 'Glycémie capillaire + traitement oral', 'À faire'],
          ['10:15', 'Amina Saïdi — 412', 'Surveillance perfusion docétaxel', 'En cours'],
          ['Continu', 'Nadia Kaci — Réa 04', 'Scope + diurèse horaire', 'Critique']
        ]}
      />
    </section>
    <section>
      <SectionTitle icon={Bed} title='Mon service — 2e Chirurgie' suffix='41/56' />
      <ProgressRows
        rows={[
          ['Occupation', '41/56', 73, 'yellow'],
          ['C01 C02 C03 C04 C05 C06', '12 lits sous surveillance', 60, 'red'],
          ['C13 C14 C15 C16 C17 C18', '7 libérations prévues', 48, 'teal']
        ]}
      />
      <div className='hospital-console__notice hospital-console__notice--yellow'>
        Stock service : Héparine 5000 UI sous seuil (12)
      </div>
    </section>
  </div>
);

const ManagerContent = () => (
  <div className='hospital-console__twocol'>
    <section>
      <SectionTitle icon={Bed} title='Occupation par zone' />
      <ProgressRows
        rows={[
          ['Urgences', '13/16 · 81 %', 81, 'red'],
          ['Réanimation', '17/20 · 85 %', 85, 'red'],
          ['1er — Médecine', '48/60 · 80 %', 80, 'yellow'],
          ['2e — Chirurgie', '41/56 · 73 %', 73, 'yellow'],
          ['3e — Mère-enfant', '33/48 · 69 %', 69, 'teal']
        ]}
      />
    </section>
    <section>
      <SectionTitle icon={ReceiptText} title='Finances — 30 jours' />
      <ProgressRows
        rows={[
          ['Recouvrement assurance', '72 %', 72, 'blue'],
          ['Impayés', '210K DA', 14, 'red'],
          ['Coût moyen / séjour', '86 000 DA', 58, 'teal']
        ]}
      />
      <div className='hospital-console__notice'>Données synchronisées avec Odoo ERP</div>
    </section>
  </div>
);

const AdminContent = () => (
  <section>
    <SectionTitle icon={Link2} title='Connexions actives' />
    <div className='hospital-console__integrations'>
      {[
        ['OD', 'Odoo ERP', 'Connecté', 'teal'],
        ['PACS', 'PACS / DICOM — Siemens', 'Connecté', 'teal'],
        ['LAB', 'Laboratoire', 'Connecté', 'teal'],
        ['MCP', 'Serveur MCP — équipements', 'Connecté', 'teal'],
        ['STER', 'Stérilisation', 'En config.', 'yellow']
      ].map(([code, name, status, tone]) => (
        <div key={code} className='hospital-console__integration'>
          <span>{code}</span>
          <strong>{name}</strong>
          <em className={tone === 'teal' ? 'text-primary' : 'text-[#c18a00]'}>{status}</em>
        </div>
      ))}
    </div>
  </section>
);

const PatientContent = () => (
  <div className='hospital-console__twocol'>
    <section>
      <SectionTitle icon={CalendarDays} title='Prochain rendez-vous' />
      <DataRows rows={[['10:30', 'Dr. Benali — Cardiologie', 'Jeudi 5 juin 2025', 'Confirmé']]} />
      <button className='hospital-console__primaryaction' type='button'>
        <Plus aria-hidden='true' className='size-4' />
        Prendre un rendez-vous
      </button>
      <SectionTitle icon={HeartPulse} title='Mes constantes récentes' />
      <ProgressRows
        rows={[
          ['Tension artérielle', '132/84', 76, 'yellow'],
          ['Glycémie', '1.28 g/L', 58, 'teal']
        ]}
      />
    </section>
    <section>
      <SectionTitle icon={Bell} title='Notifications' />
      <AlertRows
        rows={[
          ['Vos résultats du bilan sanguin sont disponibles', 'Lecture OCR validée par le laboratoire', 'teal'],
          ['Ordonnance renouvelée par Dr. Benali', 'Ventoline · Symbicort · Cétirizine', 'blue']
        ]}
      />
      <SectionTitle icon={FileText} title='Documents récents' />
      <div className='hospital-console__documents'>
        {['CR Pneumologie', 'Bilan sanguin', 'Ordonnance', 'Radio thorax', 'Certificat', 'Carnet vaccinal'].map((doc) => (
          <div key={doc}>
            <FileText aria-hidden='true' className='size-5 text-primary' />
            <strong>{doc}</strong>
            <span>12/05/2025</span>
          </div>
        ))}
      </div>
    </section>
  </div>
);

const SectionTitle = ({ icon: Icon, title, suffix }: { icon: LucideIcon; title: string; suffix?: string }) => (
  <div className='hospital-console__sectiontitle'>
    <span>
      <Icon aria-hidden='true' className='size-4' />
      {title}
    </span>
    {suffix ? <em>{suffix}</em> : null}
  </div>
);

const DataRows = ({ rows }: { rows: string[][] }) => (
  <div className='hospital-console__rows'>
    {rows.map(([time, title, detail, status]) => (
      <div key={`${time}-${title}`} className='hospital-console__row'>
        <span className='hospital-console__time'>{time}</span>
        <strong>{title}</strong>
        <p>{detail}</p>
        <em>{status}</em>
      </div>
    ))}
  </div>
);

const AlertRows = ({ rows }: { rows: string[][] }) => (
  <div className='hospital-console__alerts'>
    {rows.map(([title, detail, tone]) => (
      <div key={title} className='hospital-console__alert'>
        <AlertCircle aria-hidden='true' className={cn('size-5', tone === 'teal' ? 'text-primary' : tone === 'yellow' ? 'text-[#c18a00]' : tone === 'blue' ? 'text-[#2f4697]' : 'text-[#c74754]')} />
        <div>
          <strong>{title}</strong>
          <p>{detail}</p>
        </div>
      </div>
    ))}
  </div>
);

const ProgressRows = ({ rows }: { rows: (string | number)[][] }) => (
  <div className='hospital-console__progressrows'>
    {rows.map(([label, value, width, tone]) => (
      <div key={String(label)} className='hospital-console__progressrow'>
        <div>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
        <div className='hospital-console__track'>
          <span className={toneClasses[tone as Tone].fill} style={{ width: `${width}%` }} />
        </div>
      </div>
    ))}
  </div>
);
