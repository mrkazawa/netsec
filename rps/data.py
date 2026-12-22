# -*- coding: utf-8 -*-
"""Single source: course identity, CPL, CPMK, EHE modules, AI levels, rules, references.
CPL, CPMK and description: Kurikulum 2025 Sistem Informasi, No. 002/UC-SIFT/CUR/VI/2025."""

COURSE = dict(kode="ISB02503402", nama="Network Security", nama_id="Keamanan Jaringan", sks=3, semester=4,
              prodi="Information Systems (Sistem Informasi), Bachelor (S1)",
              periode="2026-2 (even semester)", dokumen="RPS/ISB02503402/2026-2",
              dosen="Yustus Eko Oktian, S.T., M.Sc., Ph.D.", revisi="19 December 2026")

CPMK_ID = ("Mahasiswa mampu menjelaskan prinsip dasar keamanan jaringan komputer, menganalisis potensi ancaman "
           "dan serangan, serta menerapkan teknik pengamanan jaringan.")
CPMK = ("Students are able to explain the basic principles of computer network security, analyse potential threats "
        "and attacks, and apply network security techniques.")
CPMK_PARTS = {"P1": "explain the basic principles", "P2": "analyse potential threats and attacks",
              "P3": "apply network security techniques"}

DESCRIPTION = (
    "Network Security gives students the basic principles for protecting computer networks against threats and attacks. "
    "Students learn network security concepts, types of cyber attack, and common techniques to detect and reduce risk, "
    "including other security systems in the network infrastructure. Through case studies and practice, students analyse "
    "potential vulnerabilities and apply effective network security solutions.")

CPL = {
    2: ("Initiative and Adaptability",
        "Develop initiative and adapt to developments in information systems and technology and to socio-economic, public health, "
        "environmental and cultural dynamics at local, national and global level, based on Integrity, Professionalism and Entrepreneurship."),
    3: ("Analytical and Critical Thinking",
        "Develop conceptual thinking logically, analytically and critically, focused on improving the quality and advancement of "
        "integrated information systems for organisational business process improvement."),
    6: ("Decision Making",
        "Make holistic decisions that address issues in information systems and technology or entrepreneurship, based on knowledge, "
        "learning experience, ethics and sustainability."),
}
# Indicator names follow the list in CEdX: id -> (CPL, name, short name)
IND = {
    "2.1": (2, "Initiative and participation intensity", "Initiative"),
    "3.1": (3, "Idea quality", "Idea quality"),
    "3.2": (3, "Accuracy of analysis", "Analysis accuracy"),
    "3.3": (3, "Critical depth of review", "Critical depth"),
    "6.1": (6, "Completeness and accuracy of information", "Information accuracy"),
    "6.2": (6, "Risk analysis accuracy", "Risk accuracy"),
    "6.3": (6, "Accuracy of decision", "Decision accuracy"),
}
CPL_ORDER = [2, 3, 6]
IND_ORDER = ["2.1", "3.1", "3.2", "3.3", "6.1", "6.2", "6.3"]
BLOOM = {2: "Understand", 3: "Apply", 4: "Analyse"}

# EC-Council Ethical Hacking Essentials v2: module name, questions and % in exam 112-52.
EHE = {
    1: ("Information Security Fundamentals", 7, 10),
    2: ("Ethical Hacking Fundamentals", 5, 6),
    3: ("Malware Threats and Countermeasures", 7, 10),
    4: ("Ethical Hacking Phases", 8, 11),
    5: ("Password Cracking Techniques and Countermeasures", 3, 4),
    6: ("Social Engineering Techniques and Countermeasures", 5, 6),
    7: ("Network Level Attacks and Countermeasures", 8, 11),
    8: ("Web Application Attacks and Countermeasures", 9, 12),
    9: ("Wireless Attacks and Countermeasures", 5, 6),
    10: ("Mobile, IoT, and OT Attacks and Countermeasures", 9, 12),
    11: ("Cloud Computing Threats and Countermeasures", 6, 8),
    12: ("Penetration Testing Fundamentals", 3, 4),
}
RANGE = "https://mrkazawa.github.io/uco-ethical-hacking/modules/m%02d/"

AI_GUIDE = ("UC/GUI/REC/18, Guideline for the Use of Generative Artificial Intelligence, "
            "Universitas Ciputra, effective 24 January 2025")
AI_LEVELS = [
    (1, "No AI", "The work is done without any AI help."),
    (2, "AI-Assisted Idea Generation and Structuring", "AI may help to brainstorm, outline and find sources. No AI-written content goes into the final work."),
    (3, "AI-Assisted Editing", "Level 2, plus AI may correct the language of text you wrote yourself. AI adds no new content."),
    (4, "AI Task Completion, Human Evaluation", "AI may complete a stated part of the task. You must analyse and evaluate what it produced."),
    (5, "Full AI", "AI is a collaborator throughout. You must be able to explain all of the work."),
]
AI_RULES = [
    "**Declare.** End every report with the [AI use record](ai.md#ai-use-record). Write \"No AI used\" if that is the case.",
    "**Check yourself.** Run the report body through an AI detector (for example ZeroGPT) before submitting and attach the result.",
    "**30% limit.** The university limit for AI-detected text is 30%. Above it, the report is returned. You may revise it within the period the lecturer sets, and it is still graded with the full rubric. The limit is not permission to use AI text where the level of the task forbids it.",
    "**Evidence is real.** Screenshots, logs, configurations and test results come from the class material or from your own work. AI-made evidence is fabrication.",
    "**Protect data.** Do not paste real passwords, personal data or real company network details into an AI tool.",
    "**Explain it.** The lecturer may ask you to explain any part of your work. A part you cannot explain is graded as missing evidence.",
    "**Fair checking.** A detector result alone is never treated as proof. The lecturer explains the result and hears you before deciding.",
]

RULES = [
    "The rubrics on this site are discussed and agreed in week 1.",
    "Lecturer and students are in class on time. The lateness limit is 15 minutes for both.",
    "Late work is penalised under the university rule shown in CEdX.",
    "Plagiarism or fabricated evidence cancels the score of that task.",
    "Attending or submitting under another person's identity gives a score of 0 for the course.",
    "Mastery is a score of 70. A task below 70 may be resubmitted once, within two weeks of feedback, with a maximum score of 70. For ALP the resubmission is a new incident.",
    "A student who misses an assessment because of illness or an approved activity takes an equivalent version. Tell the lecturer before the session, or as soon as possible in an emergency.",
    "A student with a disability or special need may ask for adjusted time, format or equipment, if possible by week 2. The outcome that is assessed stays the same.",
    "Security techniques are practised only in the class environment. See [Lab and ethics rules](ethics.md).",
]

REFS = [
    ("Main", "EC-Council. *Ethical Hacking Essentials (EHE), Version 2*. Exam code 112-52."),
    ("Main", "NIST. (2024). [*Cybersecurity Framework (CSF) 2.0*](https://www.nist.gov/cyberframework)."),
    ("Main", "NIST. (2025). [*SP 800-61 Rev. 3: Incident Response Recommendations and Considerations for Cybersecurity Risk Management*](https://csrc.nist.gov/pubs/sp/800/61/r3/final)."),
    ("Supporting", "NIST. (2020). [*SP 800-207: Zero Trust Architecture*](https://csrc.nist.gov/pubs/sp/800/207/final)."),
    ("Supporting", "OWASP. (2021). [*OWASP Top 10:2021*](https://owasp.org/Top10/2021/), the edition used in EHE v2."),
    ("Supporting", "FIRST. (2023). [*Common Vulnerability Scoring System v4.0*](https://www.first.org/cvss/v4-0/)."),
    ("Supporting", "MITRE. [*ATT&CK*](https://attack.mitre.org/), knowledge base of adversary tactics and techniques."),
    ("Supporting", "Wireshark Foundation. [*Wireshark User's Guide*](https://www.wireshark.org/docs/wsug_html_chunked/)."),
    ("Supporting", "Republic of Indonesia. Law No. 11 of 2008 on Electronic Information and Transactions, last amended by [Law No. 1 of 2024](https://peraturan.bpk.go.id/Details/274494/uu-no-1-tahun-2024)."),
    ("Supporting", "Republic of Indonesia. [Law No. 27 of 2022 on Personal Data Protection](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022)."),
]

TOOLS = [
    ("[EHE Cyber Range](https://mrkazawa.github.io/uco-ethical-hacking/)", "Quizzes and simulations for each of the 12 EHE modules, in the browser", "Before class"),
    ("[CVSS crisis simulation](https://mrkazawa.github.io/cyber/cvss/)", "Practice in rating and ordering vulnerabilities", "Week 5"),
    ("[Practice computer](practice/index.md)", "The student's own virtual machine with Ubuntu, for the ungraded practice tasks", "Every learning week, after class"),
    ("Wireshark", "Reading prepared packet captures", "Weeks 9 to 11"),
    ("[MikroTik guide](https://mrkazawa.github.io/mikrotik-guide/)", "Router configuration in WinBox", "Weeks 13 to 15"),
    ("Class lab network", "MikroTik routers and client computers, isolated from the campus network", "Weeks 13 to 16"),
]

CASES = [
    ("Kopi Senja", "Coffee shop, 3 branches", "Cashier tablets, cloud POS, guest Wi-Fi", "Customer points and phone numbers", "Guests and cashiers share one Wi-Fi network"),
    ("Klinik Sehat Bersama", "Small clinic", "Registration PCs, records server, doctor laptops", "Patient records", "One shared login at registration"),
    ("Batik Laras", "Batik shop, online and offline", "Web shop, warehouse PC, owner's phone", "Customer addresses and orders", "Web shop plugins are rarely updated"),
    ("Kos Pintar", "Boarding houses, 5 buildings", "IP cameras, smart locks, tenant app", "ID card photos and payments", "Cameras still use default settings"),
    ("Bengkel Maju Jaya", "Motorcycle workshop and parts store", "Stock PC, supplier email, cashier printer", "Supplier invoices and bank details", "Invoices are approved by email only"),
    ("Cerdas Les", "Tutoring centre with online classes", "Video class platform, shared cloud folder, staff laptops", "Children's data and grades", "The shared folder is open to anyone with the link"),
    ("Segar Katering", "Event catering", "Order app, kitchen tablets, staff phones", "Event schedules and client contacts", "Former staff still have accounts"),
    ("Trans Cepat", "Parcel courier, 2 depots", "Driver phones, tracking site, GPS units", "Delivery addresses and driver locations", "The depots connect over an unprotected link"),
]
