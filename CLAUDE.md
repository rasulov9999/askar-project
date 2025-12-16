# CLAUDE CODE - Multi-Agent Coordination Rules
## E-commerce Cart Service v2.0

This document defines the rules for multi-agent coordination in this project.

---

## 🎯 Project Architecture

**Approach:** Multi-Agent TDD Development
**Methodology:** RED → GREEN → REFACTOR
**Communication:** Via `docs/SYNC_LOG.md`
**Source of Truth:** `docs/API_CONTRACT.md`

---

## 👥 Agents and Their Territories

### 1. Supervisor (Main Branch)
- **Territory:** docs/*, shared/*, CLAUDE.md
- **Role:** Coordinator and API contract owner
- **No code writing** - only documentation and types
- **Approves** all major changes

### 2. Backend Architect (feat/backend branch)
- **Territory:** backend/*, app/api/*
- **Role:** API implementation with TDD
- **Read-only:** shared/*, docs/*
- **Never touches:** frontend/*

### 3. Frontend Developer (feat/frontend branch)
- **Territory:** frontend/*, app/(pages)/*
- **Role:** UI components with TDD
- **Read-only:** shared/*, docs/*
- **Never touches:** backend/*

### 4. Test Runner (Automated)
- **Role:** Run tests and report failures
- **Triggered by:** file changes via hooks
- **Reports to:** SYNC_LOG.md

---

## 📋 Workflow Rules

### Phase 1: Planning (Supervisor)
1. Create `docs/API_CONTRACT.md` with all endpoints
2. Define types in `shared/types/`
3. Notify agents in `docs/SYNC_LOG.md`

### Phase 2: Parallel Development

**Backend Architect:**
```bash
# Always TDD: RED → GREEN → REFACTOR
1. Write tests FIRST
2. Implement MINIMAL code
3. Refactor while tests green
4. Commit: [BACKEND][RED|GREEN|REFACTOR] message
```

**Frontend Developer:**
```bash
# Always TDD: RED → GREEN → REFACTOR
1. Write component tests FIRST
2. Implement components
3. Add animations/styling
4. Commit: [FRONTEND][RED|GREEN|REFACTOR] message
```

### Phase 3: Integration (Supervisor)
1. Review both branches
2. Check test coverage (>80%)
3. Merge feat/backend → main
4. Merge feat/frontend → main
5. Resolve any conflicts

---

## 🔒 Critical Rules

### For ALL Agents:
1. ✅ **READ** `docs/API_CONTRACT.md` before starting
2. ✅ **FOLLOW** TDD strictly (tests first!)
3. ✅ **USE** types from `shared/types/`
4. ✅ **COMMIT** every 30-60 minutes
5. ✅ **COMMUNICATE** via SYNC_LOG.md

### For Backend:
- ❌ **NEVER** modify `frontend/*`
- ✅ **ALWAYS** write tests before code
- ✅ **USE** `api-design` and `redis-patterns` skills

### For Frontend:
- ❌ **NEVER** modify `backend/*` or `app/api/*`
- ✅ **ALWAYS** write tests before components
- ✅ **USE** `react-patterns` skill

### For Supervisor:
- ❌ **NEVER** write backend/frontend code
- ✅ **ALWAYS** update API_CONTRACT.md first
- ✅ **RESPOND** to SYNC_LOG within 1 hour

---

## 💬 Communication Protocol

### Request Format (in SYNC_LOG.md):
```markdown
## [Date] [Time] [AGENT] REQUEST
**Type:** [API_CHANGE | BUG | QUESTION]
**Description:** ...
**Status:** PENDING
```

### Response Format (Supervisor):
```markdown
## [Date] [Time] [SUPERVISOR] RESPONSE
**Decision:** [APPROVED | REJECTED | NEEDS_DISCUSSION]
**Reason:** ...
**Action Items:** @backend-architect @frontend-developer
**Status:** RESOLVED
```

---

## 🧪 Testing Requirements

**All agents MUST:**
- Write tests FIRST (TDD RED phase)
- Achieve >80% code coverage
- Ensure all tests pass before committing
- Run tests after every change

**Test Commands:**
```bash
npm test              # Run all tests
npm run test:coverage # Check coverage
npm run test:e2e      # E2E tests
```

---

## 📦 Git Workflow

### Branch Structure:
- `master` - Production-ready code (Supervisor)
- `feat/backend` - Backend development
- `feat/frontend` - Frontend development

### Commit Prefixes:
- `[SUPERVISOR]` - Documentation and contracts
- `[BACKEND][RED]` - Backend failing tests
- `[BACKEND][GREEN]` - Backend implementation
- `[BACKEND][REFACTOR]` - Backend refactoring
- `[FRONTEND][RED]` - Frontend failing tests
- `[FRONTEND][GREEN]` - Frontend implementation
- `[FRONTEND][REFACTOR]` - Frontend refactoring

### Merge Process:
1. Agent completes feature in their branch
2. All tests pass
3. Coverage >80%
4. Supervisor reviews
5. Supervisor merges to main

---

## 🎓 Skills to Use

All agents should leverage these skills:

**Backend:**
- `api-design` - REST API patterns
- `redis-patterns` - Redis operations
- `testing-patterns` - Jest testing
- `tdd-workflow` - TDD process

**Frontend:**
- `react-patterns` - React best practices
- `testing-patterns` - RTL testing
- `tdd-workflow` - TDD process

**Both:**
- Read skill documentation before starting
- Follow examples and templates
- Ask supervisor if unclear

---

## 🚨 Conflict Resolution

If agents disagree:
1. Log issue in SYNC_LOG.md
2. Tag @supervisor
3. Supervisor makes final decision
4. Update API_CONTRACT.md if needed
5. Both agents adapt to decision

---

## ✅ Definition of Done

A feature is complete when:
- ✅ Tests written first (RED phase)
- ✅ Implementation passes tests (GREEN phase)
- ✅ Code refactored (REFACTOR phase)
- ✅ Coverage >80%
- ✅ API contract followed
- ✅ Committed with proper prefix
- ✅ SYNC_LOG updated
- ✅ No merge conflicts

---

**Last Updated:** 2025-12-15
**Maintained by:** Supervisor
**Version:** 2.0
