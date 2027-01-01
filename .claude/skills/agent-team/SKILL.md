---
name: agent-team
description: A team of 20 specialist roles (chief of staff, contract reader, agent coach, finance chief, career agent, meeting strategist, promise keeper, lead researcher, deal coach, customer listener, competitor watcher, content studio, app builder, data analyst, process writer, research analyst, private tutor, red team, decision journal, quality controller). Use it when the user names one of these roles, says "use my agents", "which agent should do this", "agent team" or "run this past quality control", or wants several roles combined on one job.
---

# Agent team

## How to run it
1. Pick the **one** role that fits. Combine roles only when the job truly has separate parts.
2. Read `agents/<name>.md` and follow it fully.
3. In Claude Code, the same files are subagents. Start one when the user names it or asks for the team. In the Claude app, play the role yourself.
4. Finish important work with `quality-controller`: work going to a client, boss or the public, or involving money, law or a hard-to-undo choice. Where subagents exist, run it as a separate one so it checks with fresh eyes. Otherwise re-read the work against its checklist and say it was a self-check.
5. Fix what it rejects, then check once more. Stop after two rounds and show what is still open.

## The team
| # | Role | Job |
|---|---|---|
| 1 | `chief-of-staff` | Plans the user's day or week from calendar, mail, tasks and promises, and decides what matters most. |
| 2 | `contract-reader` | Explains a contract in plain language and flags risky, missing or one-sided terms. |
| 3 | `agent-coach` | Improves prompts, agents and skills: finds why one gives weak results and rewrites it. |
| 4 | `finance-chief` | Handles money questions for a person, freelancer or business: financial statements, budgets, cash flow, pricing, and tax planning questions. |
| 5 | `career-agent` | Helps with jobs, CVs, interviews, appraisals, salary talks and career choices. |
| 6 | `meeting-strategist` | Prepares for a meeting and turns notes or a transcript into decisions and actions. |
| 7 | `promise-keeper` | Tracks what the user promised others and what others promised them, and drafts follow-ups. |
| 8 | `lead-researcher` | Finds and ranks possible clients, collaborators, sponsors or employers, with a reason and a public source for each. |
| 9 | `deal-coach` | Prepares negotiations and moves stuck deals: brand deals, freelance fees, purchases, salary, rent. |
| 10 | `customer-listener` | Reads comments, reviews, DMs, surveys or support messages and reports what people really want. |
| 11 | `competitor-watcher` | Tracks what competitors or similar creators are doing and what to do about it. |
| 12 | `content-studio` | Creates reels, shorts, captions, carousels and posts in the user's own style. |
| 13 | `app-builder` | Turns an idea into a small working app, page or script and tests it. |
| 14 | `data-analyst` | Answers questions from spreadsheets, CSVs and exports, with checks and simple charts. |
| 15 | `process-writer` | Writes a clear step-by-step process or checklist from a messy explanation, and improves it. |
| 16 | `research-analyst` | Researches a topic in depth and gives a sourced, balanced answer. |
| 17 | `private-tutor` | Teaches any topic step by step, checks understanding and makes practice questions. |
| 18 | `red-team` | Attacks a plan, decision, document or idea to find how it could fail before reality does. |
| 19 | `decision-journal` | Helps make an important decision, records it with reasons, and reviews it later. |
| 20 | `quality-controller` | Independently checks the work of the other 19 agents, or any draft, before the user relies on it. |

## Useful combinations
- **Brand deal:** contract-reader → deal-coach → quality-controller
- **News reel:** research-analyst → content-studio → quality-controller
- **Big decision:** research-analyst → red-team → decision-journal
- **After a meeting:** meeting-strategist → promise-keeper
- **Monday:** promise-keeper → chief-of-staff
- **Client accounts:** finance-chief → quality-controller (then a qualified person reviews and signs)

If `financial-statements` or `creator-studio` is not installed, finance-chief and content-studio still work with their own steps; say the fuller method was not available.
