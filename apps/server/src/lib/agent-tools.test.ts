import { authorizeAgentRequest } from './agent-authorization';
import { AGENT_TOOL_NAMES, AGENT_TOOLS, resolveAgentTool } from './agent-tools';
import { describe, expect, it } from 'vitest';

describe('agent tool registry', () => {
  it('only exposes read-only tools with named scopes', () => {
    for (const name of AGENT_TOOL_NAMES) {
      const tool = AGENT_TOOLS[name];
      expect(tool.readOnly).toBe(true);
      expect(tool.requiredScopes.length).toBeGreaterThan(0);
      for (const scope of tool.requiredScopes) {
        expect(scope).not.toMatch(/write|delete|admin|\*/);
      }
    }
  });

  it('never exposes generic write or export tools', () => {
    expect(resolveAgentTool('patient.write')).toBeUndefined();
    expect(resolveAgentTool('document.download')).toBeUndefined();
    expect(resolveAgentTool('sql.execute')).toBeUndefined();
  });

  it('marks the pre-visit brief as review-required', () => {
    expect(AGENT_TOOLS['clinical.generate_previsit_brief'].reviewRequired).toBe(true);
  });

  it('composes with grant authorization: tool scopes must be covered by the grant', () => {
    const grant = {
      organizationId: 'org-1',
      clinicId: 'clinic-1',
      profileId: null,
      workflowRunId: null,
      purpose: 'pre_visit_preparation',
      allowedTools: ['patient.get_summary'],
      scopes: ['patient.read', 'timeline.read'],
      expiresAt: '2999-01-01T00:00:00.000Z',
      revokedAt: null
    };
    const summary = AGENT_TOOLS['patient.get_summary'];
    const brief = AGENT_TOOLS['clinical.generate_previsit_brief'];

    expect(
      authorizeAgentRequest(grant, {
        organizationId: 'org-1', clinicId: 'clinic-1', purpose: 'pre_visit_preparation',
        tool: summary.name, requiredScopes: summary.requiredScopes
      }).allowed
    ).toBe(true);
    expect(
      authorizeAgentRequest(grant, {
        organizationId: 'org-1', clinicId: 'clinic-1', purpose: 'pre_visit_preparation',
        tool: brief.name, requiredScopes: brief.requiredScopes
      }).allowed
    ).toBe(false);
  });
});
