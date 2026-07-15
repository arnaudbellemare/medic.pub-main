'use client';

import { orpc, queryClient } from '@/lib/orpc';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Activity, Building2, MapPin, PackageCheck, Settings2, ShieldCheck, UsersRound, Workflow } from 'lucide-react';
import { useState } from 'react';

const tabs = [
  { key: 'modules', label: 'Modules', icon: PackageCheck },
  { key: 'workflows', label: 'Workflows', icon: Workflow },
  { key: 'team', label: 'Team and roles', icon: UsersRound },
  { key: 'locations', label: 'Locations', icon: MapPin },
  { key: 'hospital', label: 'Hospital hierarchy', icon: Building2 },
  { key: 'audit', label: 'Audit', icon: Activity }
] as const;

export const ClinicSettingsPage = () => {
  const [tab, setTab] = useState<(typeof tabs)[number]['key']>('modules');
  const query = useQuery(orpc.clinicProvisioning.getSettings.queryOptions());
  const data = query.data as any;
  const refresh = async () => queryClient.invalidateQueries(orpc.clinicProvisioning.getSettings.queryOptions());

  if (query.isLoading) return <div className='p-8 text-sm text-muted-foreground'>Loading clinic configuration…</div>;
  if (query.isError) return <div className='mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800'>Clinic administrator access is required, or the settings could not be loaded.</div>;

  return <main className='mx-auto w-full max-w-[1280px] space-y-5 pb-12'>
    <header className='border-b border-border pb-5'><div className='flex items-center gap-3'><span className='grid size-10 place-items-center rounded-lg bg-primary/10 text-primary'><Settings2 /></span><div><h1 className='text-2xl font-semibold'>Clinic administration</h1><p className='mt-1 text-sm text-muted-foreground'>Manage installed modules, workflow versions, role mappings, SLAs, locations, assignments, and configuration history.</p></div></div></header>
    <div className='grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]'>
      <nav className='space-y-1' aria-label='Clinic settings'>{tabs.map(item => <button key={item.key} type='button' onClick={() => setTab(item.key)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${tab === item.key ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}><item.icon className='size-4' />{item.label}</button>)}</nav>
      <div>
        {tab === 'modules' ? <Modules data={data} refresh={refresh} /> : null}
        {tab === 'workflows' ? <Workflows data={data} refresh={refresh} /> : null}
        {tab === 'team' ? <Team data={data} refresh={refresh} /> : null}
        {tab === 'locations' ? <Locations data={data} refresh={refresh} /> : null}
        {tab === 'hospital' ? <HospitalHierarchy clinicData={data} /> : null}
        {tab === 'audit' ? <Audit data={data} /> : null}
      </div>
    </div>
  </main>;
};

const Modules = ({ data, refresh }: any) => {
  const update = useMutation(orpc.clinicProvisioning.updateInstalledModule.mutationOptions({ onSuccess: refresh }));
  const [pack, setPack] = useState<unknown>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const preview = useMutation(orpc.clinicProvisioning.previewSpecialtyPack.mutationOptions());
  const install = useMutation(orpc.clinicProvisioning.installSpecialtyPack.mutationOptions({ onSuccess: refresh }));
  const readPack = async (file?: File) => { if (!file) return; try { const parsed = JSON.parse(await file.text()); setPack(parsed); setFileError(null); preview.mutate({ pack: parsed }); } catch { setPack(null); setFileError('Select a valid JSON specialty pack.'); } };
  return <SettingsSection title='Installed modules' description='Install validated specialty packs without changing application code. Disable a module without deleting historical runs.'>
    <div className='rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4'><h3 className='font-semibold'>Install specialty pack</h3><p className='mt-1 text-sm text-muted-foreground'>Upload a JSON pack to validate its contract, workflows, forms, permissions, and referenced form keys before installation.</p><input className='mt-3 block w-full text-sm' type='file' accept='application/json,.json' onChange={event => readPack(event.target.files?.[0])} />{fileError ? <p className='mt-2 text-sm text-red-700'>{fileError}</p> : null}{preview.isError ? <p className='mt-2 text-sm text-red-700'>{preview.error.message}</p> : null}{preview.data ? <div className='mt-3 flex flex-wrap items-center gap-2 text-sm'><Badge>{preview.data.displayName}</Badge><span>v{preview.data.version}</span><span>· {preview.data.workflowCount} workflows</span><span>· {preview.data.formCount} forms</span><Button size='sm' disabled={!pack || install.isPending} onClick={() => install.mutate({ pack })}>{install.isPending ? 'Installing…' : 'Install in this clinic'}</Button></div> : null}{install.isError ? <p className='mt-2 text-sm text-red-700'>{install.error.message}</p> : null}</div>
    {data.modules.map(({ installation, definition }: any) => <article key={installation.id} className='flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between'><div><div className='flex items-center gap-2'><h3 className='font-semibold'>{definition.displayName}</h3><Badge variant='outline'>v{installation.installedVersion}</Badge></div><p className='mt-1 text-sm text-muted-foreground'>{definition.description}</p></div><Button variant={installation.status === 'ACTIVE' ? 'outline' : 'default'} disabled={update.isPending} onClick={() => update.mutate({ installationId: installation.id, status: installation.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })}>{installation.status === 'ACTIVE' ? 'Disable' : 'Activate'}</Button></article>)}
  </SettingsSection>;
};

const Workflows = ({ data, refresh }: any) => <SettingsSection title='Workflow versions and policy' description='Select the clinic version and override roles, SLAs, or presentation without changing the published workflow package.'>{data.workflows.map((workflow: any) => <WorkflowEditor key={workflow.configuration.id} workflow={workflow} refresh={refresh} />)}</SettingsSection>;

const WorkflowEditor = ({ workflow, refresh }: any) => {
  const [enabled, setEnabled] = useState(workflow.configuration.enabled);
  const [versionId, setVersionId] = useState(workflow.configuration.activeVersionId);
  const [roles, setRoles] = useState(JSON.stringify(workflow.configuration.roleMappings, null, 2));
  const [slas, setSlas] = useState(JSON.stringify(workflow.configuration.slaOverrides, null, 2));
  const [presentation, setPresentation] = useState(JSON.stringify(workflow.configuration.presentationOverrides, null, 2));
  const [error, setError] = useState<string | null>(null);
  const update = useMutation(orpc.clinicProvisioning.updateWorkflowConfiguration.mutationOptions({ onSuccess: refresh }));
  const save = () => { try { setError(null); update.mutate({ configurationId: workflow.configuration.id, activeVersionId: versionId, enabled, roleMappings: JSON.parse(roles), slaOverrides: JSON.parse(slas), presentationOverrides: JSON.parse(presentation) }); } catch { setError('Overrides must be valid JSON objects.'); } };
  return <article className='rounded-xl border border-border p-4'><div className='flex flex-wrap items-start justify-between gap-3'><div><h3 className='font-semibold'>{workflow.activeVersion.title}</h3><p className='mt-1 text-sm text-muted-foreground'>{workflow.specialty?.displayName ?? 'Core clinic workflow'}</p></div><label className='flex items-center gap-2 text-sm'><input type='checkbox' checked={enabled} onChange={event => setEnabled(event.target.checked)} />Enabled</label></div><div className='mt-4 grid gap-4 md:grid-cols-3'><Field label='Active published version'><select className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={versionId} onChange={event => setVersionId(event.target.value)}>{workflow.versions.filter((version: any) => version.status === 'PUBLISHED').map((version: any) => <option key={version.id} value={version.id}>{version.version}</option>)}</select></Field><JsonField label='Role mappings' value={roles} onChange={setRoles} /><JsonField label='SLA overrides' value={slas} onChange={setSlas} /><JsonField label='Presentation overrides' value={presentation} onChange={setPresentation} wide /></div>{error ? <p className='mt-3 text-sm text-red-700'>{error}</p> : null}<Button className='mt-4' onClick={save} disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Save workflow configuration'}</Button></article>;
};

const Team = ({ data, refresh }: any) => {
  const [userId, setUserId] = useState(data.candidates[0]?.userId ?? '');
  const [role, setRole] = useState('DOCTOR');
  const [specialtyId, setSpecialtyId] = useState('');
  const [locationId, setLocationId] = useState('');
  const create = useMutation(orpc.clinicProvisioning.createPractitionerAssignment.mutationOptions({ onSuccess: refresh }));
  const toggle = useMutation(orpc.clinicProvisioning.setPractitionerAssignmentStatus.mutationOptions({ onSuccess: refresh }));
  const specialties = [...new Map(data.workflows.filter((row: any) => row.specialty).map((row: any) => [row.specialty.id, row.specialty])).values()] as any[];
  return <SettingsSection title='Practitioner assignments' description='Every practitioner needs an explicit clinic role plus optional specialty and location boundaries.'><form className='grid gap-3 rounded-xl border border-border bg-muted/20 p-4 md:grid-cols-4' onSubmit={event => { event.preventDefault(); create.mutate({ userId, clinicRole: role as any, specialtyDefinitionId: specialtyId || null, locationId: locationId || null }); }}><Field label='Practitioner'><select className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={userId} onChange={event => setUserId(event.target.value)}>{data.candidates.map((candidate: any) => <option key={candidate.userId} value={candidate.userId}>{candidate.name} · {candidate.email}</option>)}</select></Field><Field label='Role'><select className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={role} onChange={event => setRole(event.target.value)}>{['ADMIN','DOCTOR','NURSE','RECEPTIONIST','FINANCE','STOCK_MANAGER','TECHNICIAN'].map(item => <option key={item}>{item}</option>)}</select></Field><Field label='Specialty'><select className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={specialtyId} onChange={event => setSpecialtyId(event.target.value)}><option value=''>All assigned specialties</option>{specialties.map(item => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select></Field><Field label='Location'><select className='w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={locationId} onChange={event => setLocationId(event.target.value)}><option value=''>All clinic locations</option>{data.locations.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Button type='submit' disabled={!userId || create.isPending}>Add assignment</Button></form><div className='divide-y divide-border rounded-xl border border-border'>{data.assignments.map(({ assignment, practitionerName, practitionerEmail, specialtyName, locationName }: any) => <div key={assignment.id} className='flex flex-wrap items-center justify-between gap-3 p-4'><div><div className='font-medium'>{practitionerName} <span className='text-sm font-normal text-muted-foreground'>· {practitionerEmail}</span></div><div className='mt-1 text-xs text-muted-foreground'>{assignment.clinicRole} · {specialtyName ?? 'All specialties'} · {locationName ?? 'All locations'}</div></div><Button size='sm' variant='outline' onClick={() => toggle.mutate({ assignmentId: assignment.id, status: assignment.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })}>{assignment.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</Button></div>)}</div></SettingsSection>;
};

const Locations = ({ data, refresh }: any) => {
  const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [timezone, setTimezone] = useState('America/Toronto');
  const create = useMutation(orpc.clinicProvisioning.createLocation.mutationOptions({ onSuccess: async () => { setName(''); setSlug(''); await refresh(); } }));
  return <SettingsSection title='Clinic locations' description='Locations are authorization boundaries used by the context selector, workflow catalog, queues, and transitions.'><form className='grid gap-3 rounded-xl border border-border p-4 md:grid-cols-4' onSubmit={event => { event.preventDefault(); create.mutate({ name, slug, timezone }); }}><Field label='Name'><Input value={name} onChange={event => { setName(event.target.value); setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); }} /></Field><Field label='Slug'><Input value={slug} onChange={event => setSlug(event.target.value)} /></Field><Field label='Timezone'><Input value={timezone} onChange={event => setTimezone(event.target.value)} /></Field><div className='flex items-end'><Button type='submit' disabled={!name || !slug || create.isPending}>Add location</Button></div></form><div className='grid gap-3 sm:grid-cols-2'>{data.locations.map((location: any) => <div key={location.id} className='rounded-xl border border-border p-4'><div className='flex items-center gap-2 font-medium'><Building2 className='size-4 text-primary' />{location.name}</div><p className='mt-2 text-sm text-muted-foreground'>{location.timezone} · {location.status}</p></div>)}</div></SettingsSection>;
};

const Audit = ({ data }: any) => <SettingsSection title='Configuration audit' description='Recent clinic-scoped access and configuration events.'><div className='divide-y divide-border rounded-xl border border-border'>{data.audit.length ? data.audit.map((item: any) => <div key={item.id} className='grid gap-1 p-4 sm:grid-cols-[170px_110px_1fr]'><span className='text-xs text-muted-foreground'>{new Date(item.timestamp).toLocaleString()}</span><Badge variant='outline' className='w-fit'>{item.action}</Badge><span className='text-sm'>{item.description ?? `${item.resourceType} ${item.resourceId ?? ''}`}</span></div>) : <p className='p-4 text-sm text-muted-foreground'>No clinic configuration events recorded.</p>}</div></SettingsSection>;

const HospitalHierarchy = ({ clinicData }: any) => {
  const query = useQuery(orpc.departmentModules.listHierarchy.queryOptions());
  const data = query.data as any;
  const [facilityName, setFacilityName] = useState(''); const [departmentName, setDepartmentName] = useState(''); const [unitName, setUnitName] = useState(''); const [moduleTitle, setModuleTitle] = useState(''); const [moduleKey, setModuleKey] = useState('');
  const [facilityId, setFacilityId] = useState(''); const [departmentId, setDepartmentId] = useState('');
  const [departmentUserId, setDepartmentUserId] = useState(clinicData.candidates[0]?.userId ?? '');
  const [departmentRole, setDepartmentRole] = useState('CLINICIAN');
  const [resourceUnitId, setResourceUnitId] = useState(''); const [resourceName, setResourceName] = useState(''); const [resourceType, setResourceType] = useState<'ROOM' | 'BED' | 'EQUIPMENT' | 'SERVICE_POINT' | 'OTHER'>('ROOM');
  const refresh = async () => queryClient.invalidateQueries(orpc.departmentModules.listHierarchy.queryOptions());
  const facility = useMutation(orpc.departmentModules.createFacility.mutationOptions({ onSuccess: refresh }));
  const department = useMutation(orpc.departmentModules.createDepartment.mutationOptions({ onSuccess: refresh }));
  const unit = useMutation(orpc.departmentModules.createUnit.mutationOptions({ onSuccess: refresh }));
  const module = useMutation(orpc.departmentModules.createModule.mutationOptions({ onSuccess: refresh }));
  const assignment = useMutation(orpc.departmentModules.createDepartmentAssignment.mutationOptions({ onSuccess: refresh }));
  const resource = useMutation(orpc.departmentModules.createResource.mutationOptions({ onSuccess: refresh }));
  if (query.isLoading || !data) return <p className='text-sm text-muted-foreground'>Loading hospital hierarchy…</p>;
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return <SettingsSection title='Hospital hierarchy and department modules' description='Build the persistent organization → facility → department/service line → unit/ward → resource hierarchy. Department pages only operate after a module is installed here.'>
    <div className='grid gap-3 lg:grid-cols-2'>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); facility.mutate({ name: facilityName, slug: slug(facilityName), facilityType: 'HOSPITAL', timezone: 'America/Toronto' }); }}><h3 className='font-semibold'>1. Facility or campus</h3><Input className='mt-3' value={facilityName} placeholder='Central hospital campus' onChange={event => setFacilityName(event.target.value)} /><Button className='mt-3' size='sm' disabled={!facilityName}>Create facility</Button></form>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); department.mutate({ facilityId, name: departmentName, slug: slug(departmentName), kind: 'DEPARTMENT' }); }}><h3 className='font-semibold'>2. Department or service line</h3><select className='mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={facilityId} onChange={event => setFacilityId(event.target.value)}><option value=''>Select facility</option>{data.facilities.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Input className='mt-2' value={departmentName} placeholder='Cardiology department' onChange={event => setDepartmentName(event.target.value)} /><Button className='mt-3' size='sm' disabled={!facilityId || !departmentName}>Create department</Button></form>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); unit.mutate({ departmentId, name: unitName, slug: slug(unitName), unitType: 'UNIT' }); }}><h3 className='font-semibold'>3. Unit or ward</h3><select className='mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={departmentId} onChange={event => setDepartmentId(event.target.value)}><option value=''>Select department</option>{data.departments.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Input className='mt-2' value={unitName} placeholder='Cardiology step-down' onChange={event => setUnitName(event.target.value)} /><Button className='mt-3' size='sm' disabled={!departmentId || !unitName}>Create unit</Button></form>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); module.mutate({ departmentId, key: moduleKey, version: '1.0.0', title: moduleTitle, description: `${moduleTitle} persistent operational module`, configuration: { lanes: [{ id: 'work', label: 'Work queue' }], connectedRoutes: [{ label: 'Operations', href: '/operations' }] }, metrics: [], workItems: [] }); }}><h3 className='font-semibold'>4. Persistent department module</h3><select className='mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={departmentId} onChange={event => setDepartmentId(event.target.value)}><option value=''>Select department</option>{data.departments.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Input className='mt-2' value={moduleTitle} placeholder='Blood bank' onChange={event => { setModuleTitle(event.target.value); setModuleKey(slug(event.target.value)); }} /><Input className='mt-2' value={moduleKey} placeholder='blood-bank' onChange={event => setModuleKey(event.target.value)} /><Button className='mt-3' size='sm' disabled={!departmentId || !moduleTitle || !moduleKey}>Install department module</Button></form>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); assignment.mutate({ departmentId, userId: departmentUserId, role: departmentRole }); }}><h3 className='font-semibold'>5. Department assignment</h3><select className='mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={departmentId} onChange={event => setDepartmentId(event.target.value)}><option value=''>Select department</option>{data.departments.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><select className='mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={departmentUserId} onChange={event => setDepartmentUserId(event.target.value)}>{clinicData.candidates.map((item: any) => <option key={item.userId} value={item.userId}>{item.name} · {item.email}</option>)}</select><Input className='mt-2' value={departmentRole} onChange={event => setDepartmentRole(event.target.value)} /><Button className='mt-3' size='sm' disabled={!departmentId || !departmentUserId || !departmentRole}>Assign practitioner</Button></form>
      <form className='rounded-xl border border-border p-4' onSubmit={event => { event.preventDefault(); resource.mutate({ unitId: resourceUnitId, name: resourceName, code: slug(resourceName).toUpperCase(), type: resourceType }); }}><h3 className='font-semibold'>6. Room, bed, or resource</h3><select className='mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={resourceUnitId} onChange={event => setResourceUnitId(event.target.value)}><option value=''>Select unit</option>{data.units.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Input className='mt-2' value={resourceName} placeholder='Room 201 or Bed A' onChange={event => setResourceName(event.target.value)} /><select className='mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm' value={resourceType} onChange={event => setResourceType(event.target.value as typeof resourceType)}>{['ROOM','BED','EQUIPMENT','SERVICE_POINT','OTHER'].map(item => <option key={item}>{item}</option>)}</select><Button className='mt-3' size='sm' disabled={!resourceUnitId || !resourceName}>Create resource</Button></form>
    </div>
    <div className='rounded-xl border border-border p-4'><h3 className='font-semibold'>Current hierarchy</h3>{data.facilities.map((facilityRow: any) => <div key={facilityRow.id} className='mt-3'><div className='font-medium'>{facilityRow.name}</div><div className='ml-4 mt-2 space-y-2 border-l border-border pl-4'>{data.departments.filter((item: any) => item.facilityId === facilityRow.id).map((departmentRow: any) => <div key={departmentRow.id}><div className='text-sm font-medium'>{departmentRow.name}</div><div className='mt-1 text-xs text-muted-foreground'>{data.units.filter((item: any) => item.departmentId === departmentRow.id).map((item: any) => item.name).join(' · ') || 'No units'} · Modules: {data.modules.filter((item: any) => item.departmentId === departmentRow.id).map((item: any) => item.title).join(', ') || 'none'}</div></div>)}</div></div>)}</div>
  </SettingsSection>;
};

const SettingsSection = ({ title, description, children }: { title: string; description: string; children: React.ReactNode }) => <section><div className='flex items-start gap-3'><ShieldCheck className='mt-1 size-5 text-primary' /><div><h2 className='text-xl font-semibold'>{title}</h2><p className='mt-1 text-sm text-muted-foreground'>{description}</p></div></div><div className='mt-5 space-y-3'>{children}</div></section>;
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className='block'><span className='mb-1.5 block text-sm font-medium'>{label}</span>{children}</label>;
const JsonField = ({ label, value, onChange, wide }: { label: string; value: string; onChange: (value: string) => void; wide?: boolean }) => <label className={wide ? 'md:col-span-3' : ''}><span className='mb-1.5 block text-sm font-medium'>{label}</span><textarea className='min-h-28 w-full rounded-md border border-border bg-background p-2 font-mono text-xs' value={value} onChange={event => onChange(event.target.value)} /></label>;
