"""One-off SEO/AEO edits applied to the extracted fragments (idempotent).

- Adds a direct 40-60 word answer box (AEO) after the hero of each vertical page, the home page and /aged-leads.
- Softens compliance wording the owner has not confirmed (hard rule 7), in visible text AND FAQPage JSON-LD.
- Adds Guides / About links to every footer.
- Writes shared chrome partials (_top.html / _bottom.html) used by new pages (guides, about).
Usage: python3 -I scripts/seo_edits.py src/fragments
"""
import json
import re
import sys
from pathlib import Path

D = Path(sys.argv[1])

ANSWERS = {
    "index": ("What does CallNexAI do?",
              "CallNexAI is a US lead-generation and call-center partner for licensed insurance agents and agencies. "
              "We provide callback leads, live transfers, pre-closed final expense applications and aged leads for Final Expense, "
              "Medicare, ACA, Mortgage Protection and IUL. CallNexAI is not an insurance carrier or agency and does not sell policies.",
              [("/guides/how-to-compare-insurance-lead-types", "How to compare lead types"), ("/packages", "See packages")]),
    "medicare": ("What are Medicare leads?",
                 "Medicare leads are the contact details of people who asked to talk about their Medicare options, such as Medicare "
                 "Advantage, Medigap or Part D. CallNexAI delivers them to licensed agents as callback leads or as live transfers, "
                 "where an interested caller is connected to your agent in real time. We are not a carrier or agency.",
                 [("/guides/medicare-enrollment-periods-explained", "Medicare enrollment periods explained"), ("/packages", "See Medicare packages")]),
    "final-expense": ("What are final expense leads?",
                      "Final expense leads are people who asked for information about small whole life policies meant to cover funeral "
                      "and end-of-life costs. CallNexAI provides them to licensed agents as callback leads, live transfers or pre-closed "
                      "applications, scoped by state and call hours. We do not sell insurance and we do not guarantee sales.",
                      [("/guides/final-expense-leads-vs-live-transfers", "Final expense leads vs live transfers"), ("/packages", "See final expense packages")]),
    "aca": ("What are ACA leads?",
            "ACA leads are consumers who asked for help with individual or family health coverage through the federal or a state "
            "marketplace. CallNexAI connects licensed, marketplace-certified agents with them as callback leads or live transfers, "
            "filtered by state. We are not a government agency, carrier or marketplace, and we do not promise subsidies or premiums.",
            [("/guides/how-to-compare-insurance-lead-types", "How to compare lead types"), ("/packages", "See ACA packages")]),
    "mortgage-protection": ("What are mortgage protection leads?",
                            "Mortgage protection leads are homeowners who asked about life insurance that could help their family keep "
                            "paying the mortgage if an income stops. CallNexAI delivers them to licensed agents as callback leads, and live "
                            "transfers are available by custom quote. Mortgage protection is not PMI, which protects the lender, not the family.",
                            [("/guides/how-to-compare-insurance-lead-types", "How to compare lead types"), ("/packages", "See mortgage protection packages")]),
    "iul": ("What are IUL leads?",
            "IUL leads are people who asked about indexed universal life insurance: permanent life coverage with cash value credited "
            "using a market index, subject to caps and floors. CallNexAI delivers them to licensed life agents as callback leads, with "
            "live transfers by custom quote. Suitability and illustration rules still apply to every sale.",
            [("/guides/how-to-compare-insurance-lead-types", "How to compare lead types"), ("/packages", "See IUL packages")]),
    "aged-leads": ("What are aged insurance leads?",
                   "Aged leads are older insurance inquiries, grouped here by age from 7-30 days to 90+ days, sold at a lower price per "
                   "lead than fresh leads. Pick a budget and a line of insurance, and this page shows how many leads that budget buys at "
                   "each lead age, with the distribution and states for each plan.",
                   [("/guides/what-are-aged-insurance-leads", "What are aged insurance leads?")]),
}

SOFTEN = [
    # (old, new) - compliance claims not confirmed by the owner
    ("CallNexAI connects licensed agents with them at the moment they are ready to talk, with compliance built into how we work.",
     "CallNexAI connects licensed agents with them at the moment they are ready to talk."),
    ("We design it around CMS marketing guidance and TCPA consent requirements and work with your compliance expectations. "
     "Your agency remains responsible for its own compliance, so confirm requirements with your carriers and counsel.",
     "We share how each campaign sources and contacts prospects so you can review it. CallNexAI does not give legal or compliance "
     "advice, and your agency remains responsible for its own compliance, so confirm requirements with your carriers and counsel."),
    (">Build compliant outreach<", ">Plan your outreach<"),
]
FAQ_Q_OLD, FAQ_Q_NEW = "Is the outreach compliant?", "Who is responsible for compliance?"


def words(s):
    return len(s.split())


def answer_html(q, a, links):
    ls = " ".join(f'<a class="btn btn-ghost btn-sm" href="{u}">{t}</a>' for u, t in links)
    return (f'\n    <section class="section answer" id="answer" data-sec="Quick answer"><div class="wrap">'
            f'<div class="answer-box panel"><p class="kicker">Quick answer</p><h2>{q}</h2><p>{a}</p>'
            f'<div class="answer-links">{ls}</div></div></div></section>')


for name, (q, a, links) in ANSWERS.items():
    assert 40 <= words(a) <= 60, (name, words(a))
    p = D / f"{name}.html"
    s = p.read_text(encoding="utf-8")
    if 'id="answer"' not in s:
        if name == "aged-leads":
            s = s.replace("  </main>", answer_html(q, a, links) + "\n  </main>", 1)
        else:
            i = s.index('<section class="hero"')
            j = s.index("</section>", i) + len("</section>")
            s = s[:j] + answer_html(q, a, links) + s[j:]
    for old, new in SOFTEN:
        s = s.replace(old, new)
    s = s.replace(f"<summary>{FAQ_Q_OLD}</summary>", f"<summary>{FAQ_Q_NEW}</summary>")
    p.write_text(s, encoding="utf-8")

for p in D.glob("*.html"):
    if p.name.startswith("_"):
        continue
    s = p.read_text(encoding="utf-8")
    if '<a href="/guides">Guides</a>' not in s:
        s = re.sub(r'(<li><a href="/aged-leads">Aged Leads</a></li>)(<li><a href="/#contact">Contact</a></li></ul></div>)',
                   r'\1<li><a href="/guides">Guides</a></li><li><a href="/about">About</a></li>\2', s)
    p.write_text(s, encoding="utf-8")

for p in D.glob("*.json"):
    d = json.loads(p.read_text(encoding="utf-8"))
    for b in d.get("jsonld", []):
        if b.get("@type") == "FAQPage":
            for qa in b["mainEntity"]:
                if qa["name"] == FAQ_Q_OLD:
                    qa["name"] = FAQ_Q_NEW
                for old, new in SOFTEN:
                    qa["acceptedAnswer"]["text"] = qa["acceptedAnswer"]["text"].replace(old, new)
    p.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# shared chrome for new pages, taken from aged-leads (nav without aria-current)
s = (D / "aged-leads.html").read_text(encoding="utf-8")
top = s[: s.index('  <main id="main">')].replace(' aria-current="page"', "")
bottom = s[s.index("  </main>") + len("  </main>"):]
(D / "_top.html").write_text(top, encoding="utf-8")
(D / "_bottom.html").write_text(bottom, encoding="utf-8")
print("ok")
