"""Rebuild agents.json from .claude/agents. Run: python agents-page/build.py"""
import json, os, re
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, "..", ".claude", "agents")
GROUPS = [
 ("My day", [("chief-of-staff", "Chief of Staff", "Plans your day and week", "Plan my day. I have "), ("meeting-strategist", "Meeting Strategist", "Prepares you, then sorts the notes", "I have a meeting with "), ("promise-keeper", "Promise Keeper", "Follow-ups for what you owe people", "I promised "), ("decision-journal", "Decision Journal", "Helps you choose", "Help me decide: ")]),
 ("Papers and money", [("contract-reader", "Contract Reader", "Finds risky terms in any agreement", "Is this contract safe? "), ("finance-chief", "Finance Chief", "Budgets, accounts, cash flow", "Check these numbers: "), ("deal-coach", "Deal Coach", "What to charge and what to say", "They offered me "), ("lead-researcher", "Lead Researcher", "Finds people worth approaching", "Find brands that suit ")]),
 ("Content", [("content-studio", "Content Studio", "Reels, scripts, captions", "Make a reel about "), ("customer-listener", "Customer Listener", "What your followers really want", "Here are my comments: "), ("competitor-watcher", "Competitor Watcher", "What similar creators are doing", "What are creators doing about ")]),
 ("Find out", [("research-analyst", "Research Analyst", "Checks what is true, with sources", "Is it true that "), ("data-analyst", "Data Analyst", "Explains your numbers", "Explain this data: "), ("private-tutor", "Private Tutor", "Teaches anything, step by step", "Teach me "), ("red-team", "Red Team", "Finds what could go wrong", "Here is my plan: ")]),
 ("Build and improve", [("app-builder", "App Builder", "Turns an idea into an app plan or code", "I want an app that "), ("process-writer", "Process Writer", "Clear steps and checklists", "Write a checklist for "), ("career-agent", "Career Agent", "CV, interviews, appraisals", "Improve this CV line: "), ("agent-coach", "Agent Coach", "Makes prompts work better", "Fix this prompt: "), ("quality-controller", "Quality Controller", "Double-checks any answer", "Check this: ")]),
]
out = []
for g, items in GROUPS:
    for id_, name, job, start in items:
        t = open(os.path.join(src, id_ + ".md"), encoding="utf-8").read().split("---", 2)[2].strip()
        out.append(dict(id=id_, group=g, name=name, job=job, start=start, web=id_ in ("research-analyst", "competitor-watcher", "lead-researcher"), prompt=t))
assert len(out) == len([f for f in os.listdir(src) if f.endswith(".md")]) == 20
json.dump(out, open(os.path.join(here, "agents.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
