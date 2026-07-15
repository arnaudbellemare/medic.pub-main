export type AgentToolName =
  | 'patient.get_summary'
  | 'patient.get_changes_since'
  | 'encounter.get_latest'
  | 'workflow.list_open'
  | 'clinical.generate_previsit_brief';

export type AgentToolDefinition = {
  name: AgentToolName;
  requiredScopes: string[];
  readOnly: true;
  reviewRequired: boolean;
};

/**
 * First-party agent tool registry (plan section 8.3). Every tool is read-only:
 * draft/suggestion writes stay disabled until the human-review routing ships.
 */
export const AGENT_TOOLS: Record<AgentToolName, AgentToolDefinition> = {
  'patient.get_summary': {
    name: 'patient.get_summary',
    requiredScopes: ['patient.read', 'timeline.read'],
    readOnly: true,
    reviewRequired: false
  },
  'patient.get_changes_since': {
    name: 'patient.get_changes_since',
    requiredScopes: ['patient.read', 'timeline.read'],
    readOnly: true,
    reviewRequired: false
  },
  'encounter.get_latest': {
    name: 'encounter.get_latest',
    requiredScopes: ['encounter.read'],
    readOnly: true,
    reviewRequired: false
  },
  'workflow.list_open': {
    name: 'workflow.list_open',
    requiredScopes: ['workflow.read'],
    readOnly: true,
    reviewRequired: false
  },
  'clinical.generate_previsit_brief': {
    name: 'clinical.generate_previsit_brief',
    requiredScopes: ['patient.read', 'timeline.read', 'brief.create'],
    readOnly: true,
    reviewRequired: true
  }
};

export const resolveAgentTool = (tool: string): AgentToolDefinition | undefined =>
  AGENT_TOOLS[tool as AgentToolName];

export const AGENT_TOOL_NAMES = Object.keys(AGENT_TOOLS) as AgentToolName[];
