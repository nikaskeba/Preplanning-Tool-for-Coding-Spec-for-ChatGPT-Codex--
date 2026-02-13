export const ARTIFACT_SCHEMAS: Record<string, string> = {
  app_snapshot: `{
  "problem": "string",
  "target_users": ["string"],
  "value_proposition": "string",
  "success_metrics": ["string"],
  "constraints": ["string"],
  "non_goals": ["string"]
}`,
  users_use_cases: `{
  "personas": [
    { "name": "string", "description": "string", "needs": ["string"], "pains": ["string"] }
  ],
  "primary_use_cases": [
    { "title": "string", "description": "string", "priority": "must|should|could" }
  ],
  "out_of_scope_use_cases": ["string"]
}`,
  user_flows: `{
  "happy_path_steps": ["string"],
  "edge_cases": [
    { "case": "string", "expected_behavior": "string" }
  ],
  "entry_conditions": ["string"],
  "exit_conditions": ["string"]
}`,
  screens: `{
  "platform": "web|mobile|both",
  "navigation_pattern": "string",
  "screens": [
    {
      "name": "string",
      "purpose": "string",
      "inputs": ["string"],
      "actions": ["string"],
      "states": ["loading", "empty", "error", "success"],
      "navigation": { "from": ["string"], "to": ["string"] }
    }
  ]
}`,
  data_model: `{
  "entities": [
    {
      "name": "string",
      "fields": [
        { "name": "string", "type": "string|number|boolean|date|json", "required": true, "notes": "string" }
      ],
      "relationships": [
        { "to": "string", "type": "one_to_many|many_to_many|one_to_one", "notes": "string" }
      ]
    }
  ],
  "data_retention": "string",
  "privacy_notes": ["string"]
}`,
  business_rules: `{
  "roles": ["string"],
  "permissions": [
    { "role": "string", "can": "string", "resource": "string" }
  ],
  "validation_rules": ["string"],
  "error_messages_tone": "friendly|neutral"
}`,
  integrations_nfr: `{
  "integrations": [
    { "name": "string", "purpose": "string", "data_in": ["string"], "data_out": ["string"] }
  ],
  "nfr": {
    "performance": "string",
    "security": "string",
    "logging": "string",
    "backups": "string",
    "rate_limits": "string"
  }
}`,
  build_pack: `{
  "build_pack_human_md": "string",
  "build_pack_json": {
    "project": { "title": "string" },
    "app_snapshot": {},
    "users_use_cases": {},
    "user_flows": {},
    "screens": {},
    "data_model": {},
    "business_rules": {},
    "integrations_nfr": {},
    "implementation_notes": {
      "recommended_stack": "string",
      "repo_structure": ["string"],
      "testing": ["string"],
      "deployment": ["string"]
    },
    "acceptance_tests": ["string"]
  },
  "acceptance_checklist": ["string"]
}`,
};
