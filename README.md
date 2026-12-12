# RISE – Alumni Mentorship Platform
**Department of Information Science and Engineering (ISE)**  
**Basaveshwar Engineering College (BEC), Bagalkote**

> **Connect. Learn. Grow.**

---

## 1. Project Overview

**RISE** is a dedicated, web-based alumni mentorship platform built specifically for the **Department of Information Science and Engineering (ISE)** at **Basaveshwar Engineering College (BEC), Bagalkote**. 

The platform bridges the gap between classroom academics and software industry expectations by pairing ISE undergraduates with verified BEC ISE alumni working at top tech organizations (e.g. Google, Microsoft, Cisco, Infosys, Bosch) for:
- One-on-one placement and career preparation
- Data Structures & Algorithms (DSA) roadmaps and mock interviews
- Technical feedback on Mini Projects, Capstones, and AI research
- Higher studies guidance (GRE, GATE, MS abroad)

### Strategic Positioning within BEC Ecosystem
RISE is designed to **complement** existing BEC alumni initiatives such as **BECAA** (Basaveshwar Engineering College Alumni Association) and the **Namma BEC Alumni App**. While BECAA focuses on broad reunions and institutional endowments, and Namma BEC provides a college-wide alumni mobile directory, **RISE provides a dedicated, structured department-level mentorship layer** with:
- Transparent rule-based skill and goal matching
- Formal request and approval workflows
- Collaborative milestones with interactive progress bars (0-100%)
- Authorised ISE faculty verification gate

---

## 2. Technology Stack

- **Frontend**: React 18 + TypeScript (Vite bundler)
- **Styling**: Tailwind CSS
- **Design System & UI**: shadcn/ui design standards with professional educational blue palette
- **Icons**: Lucide React
- **Backend & Database**: Supabase PostgreSQL with Row Level Security (RLS)
- **Authentication**: Supabase Auth (Role-based access for Student, Alumni, Admin)

---

## 3. Database Architecture (8 Relational Tables)

The complete SQL schema is available in [`src/supabase/schema.sql`](./src/supabase/schema.sql) and can be executed directly in the Supabase SQL Editor:

1. `profiles`: Core account table (`id`, `full_name`, `email`, `role`, `profile_image`, `status`, `created_at`).
2. `student_profiles`: Student academic and skill profile (`user_id`, `usn`, `department`, `semester`, `skills`, `interests`, `career_goals`, `preferred_mentorship_areas`).
3. `alumni_profiles`: Alumni career and credentials (`user_id`, `usn`, `graduation_year`, `company`, `job_role`, `skills`, `expertise`, `experience`, `linkedin_url`, `verification_status`, `verification_notes`).
4. `mentorship_requests`: Formal student requests with unique constraint preventing duplicate requests (`student_id`, `alumni_id`, `message`, `mentorship_goal`, `status`, `response_note`).
5. `mentorship_connections`: Active mentorship pairings (`student_id`, `alumni_id`, `request_id`, `connection_status`).
6. `mentorship_goals`: Milestones with target dates and progress slider (`connection_id`, `title`, `description`, `target_date`, `progress`, `status`).
7. `announcements`: Department announcements posted by faculty admin (`title`, `description`, `category`, `created_by`).
8. `mentorship_activities`: Session logging for mentoring calls and reviews (`connection_id`, `activity_description`, `activity_date`, `logged_by`).
9. `notifications`: In-app reactive alerts for request approvals, rejections, announcements, and goals.

---

## 4. Key Workflows & Features

### A. Skill-Based Mentor Matching Engine (`src/lib/matching.ts`)
Transparent rule-based algorithm matching students with verified alumni:
- **Direct Skill Overlap**: Matches student tech skills against alumni skills and expertise.
- **Interest & Domain Overlap**: Aligns student placement interests with alumni guidance focus.
- **Career Goal Alignment Bonus**: Keywords in student aspirations evaluated against alumni roles.
- **Experience Weighting**: Credits alumni industry tenure.
- **Explainability**: Generates human-readable explanations (e.g., *"92% Match – Overlap in Java, DSA and System Design"*).

### B. Student Dashboard
- Real-time recommended mentors ranked by match score
- Search & filter by skills, company, job role, and graduation year
- Mentorship request modal with custom message and specific initial goal
- Sent requests tracker (Pending, Accepted, Rejected)
- Connected mentors view
- Goals & Progress tracker (interactive progress sliders, mark complete, add new goal)
- Profile & skills editor

### C. Alumni Dashboard
- Verification status gate: **Pending alumni cannot view or accept requests** until faculty coordinator approval
- Incoming mentorship requests with mentee USN, semester, career ambition, and personal note
- One-click Accept or Reject with optional feedback note
- Connected students overview
- Goal milestone tracker & activity session logger
- Profile & tech stack editor

### D. Faculty Admin / Governance Dashboard
- Six high-level metrics cards: Registered Students, Registered Alumni, Verified Alumni, Pending Verification, Active Connections, Pending Requests
- Alumni Verification Table: Review USN, graduation year, LinkedIn, and one-click **Approve** or **Reject** with recorded faculty notes
- User Management: Inspect, search, activate, or suspend student/alumni accounts
- Announcements Manager: Broadcast events and webinars to all students and alumni
- Mentorship Monitoring: Oversee active connections and milestone progress

### E. Interactive Demo Switcher
A persistent top bar allows project guides and faculty evaluators to switch seamlessly between:
- **Student**: Siddharth Hiremath (7th Sem ISE, USN: 2BA21IS045)
- **Student**: Ananya Bagalkot (5th Sem ISE, USN: 2BA22IS012)
- **Alumni Mentor (Approved)**: Pooja Kulkarni (Senior Software Engineer @ Google, Batch 2020)
- **Alumni (Pending Verification)**: Veena Angadi (Software Engineer @ Capgemini, Batch 2024)
- **Faculty Admin**: Dr. Bharati M. / ISE Department Mentorship Lead

---

## 5. Running the Application Locally

1. Navigate to the project root:
   ```bash
   cd rise-alumni-mentorship
   ```

2. Build the project:
   ```bash
   npm run build
   ```

3. Launch development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.
