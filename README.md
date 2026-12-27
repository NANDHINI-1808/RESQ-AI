# RESQ AI
### Intelligent NDR Rescue & RTO Prevention Platform

**Turning Failed Deliveries into Successful Delivery Opportunities.**

`React` `TypeScript` `AI-Powered Workflows` `Multilingual` `Enterprise Dashboard` `Netlify`

Built for **India AI Open — Round 2 | Forward Deployed Engineer Challenge**

---

## 📖 Project Overview

RESQ AI is an intelligent Non-Delivery Report (NDR) rescue and Return-to-Origin (RTO) prevention platform designed to improve delivery recovery experiences in e-commerce logistics.

Failed delivery attempts create operational inefficiencies, increase reverse logistics costs, and negatively impact customer satisfaction. Traditional delivery recovery processes often depend on manual follow-ups and fragmented communication.

RESQ AI addresses this challenge through a unified workspace that brings together shipment visibility, multilingual customer conversations, NDR management, and structured delivery recovery workflows.

Rather than treating a failed delivery as a final outcome, RESQ AI transforms it into an opportunity for intelligent customer engagement and recovery.

### The Core Approach

| Component | Responsibility |
|---|---|
| AI Conversation Experience | Understand customer intent and guide resolution |
| NDR Management | Organize and monitor failed delivery cases |
| Recovery Workflows | Support retry scheduling, address correction, and COD confirmation |
| Analytics | Visualize delivery trends and recovery insights |
| Human Oversight | Keep operational decisions transparent and reviewable |

---

## ✨ Key Features

**📊 Intelligent Overview Dashboard**

A centralized dashboard presenting shipment activity, NDR trends, recovery indicators, and operational insights.

**🤖 AI Conversations Workspace**

An interactive customer communication interface featuring conversation history, customer context, shipment information, NDR reasons, suggested replies, and resolution summaries.

**🌐 Multilingual Communication**

Conversation scenarios designed to support:
- English
- Hindi
- Hinglish
- Tamil

**📦 Shipment Management**

A structured shipment workspace with AWB details, delivery status, customer information, and NDR context.

**🚚 NDR Management**

Organized failed delivery cases across major categories:
- Customer Not Reachable
- Address Issue
- Future Delivery Requested
- Customer Refused
- COD Not Ready

**🔄 Delivery Recovery Workflows**

Interactive interfaces for delivery retry scheduling, address correction, customer follow-up, and COD readiness confirmation.

**📈 Analytics & Insights**

Visual representations of NDR distribution, shipment activity, recovery trends, and operational performance.

**🧪 AI Evaluation Workspace**

A dedicated interface for reviewing conversation scenarios, language coverage, and evaluation information.

**👥 Customer & Brand Management**

Organized views for customer information, brand-level shipment context, and customer activity.

**⏰ Reminders & Activity Logs**

Interfaces for follow-up tracking, reminders, and operational activity visibility.

**⚙️ Enterprise Settings**

Centralized settings, integrations, team management, and application preferences.

**🎨 Premium User Experience**

A modern enterprise SaaS interface featuring clean typography, structured navigation, responsive layouts, subtle motion, and consistent visual design.

---

## 🔄 How It Works

RESQ AI follows a structured delivery recovery journey.

```text
Failed Delivery Attempt
          |
          ▼
     NDR Detection
          |
          ▼
  Identify Failure Reason
          |
          ▼
 Customer Conversation
          |
          ▼
  Understand Customer Intent
          |
          ▼
   Select Recovery Action
          |
     ┌────┼─────────────┐
     ▼    ▼             ▼
  Retry  Address      COD
 Delivery Correction Confirmation
     |    |             |
     └────┼─────────────┘
          |
          ▼
  Review Resolution Status
          |
          ▼
  Dashboard & Analytics
```

### Recovery Journey

1. **Identify:** Recognize the failed delivery and associated NDR reason.
2. **Understand:** Review customer context and delivery failure details.
3. **Engage:** Communicate through multilingual conversation scenarios.
4. **Recommend:** Present appropriate recovery options.
5. **Resolve:** Guide the customer through the selected recovery workflow.
6. **Monitor:** Review the case status and recovery information.

---

## 🌍 Multilingual AI Experience

RESQ AI is designed around the communication needs of Indian e-commerce customers.

| Language | Supported Experience |
|---|---|
| English | Customer delivery conversations |
| Hindi | Hindi conversation scenarios |
| Hinglish | Mixed Hindi-English communication |
| Tamil | Tamil customer communication |

The conversation interface is designed to make delivery recovery more accessible and customer-friendly.

*Actual AI language-generation capabilities depend on the configured AI engine. Demo conversations should be identified as simulated when no live AI service is connected.*

---

## 🏗️ Application Architecture

The frontend is organized into modular pages, reusable UI components, and dedicated data/service layers.

```text
              RESQ AI APPLICATION
                       |
             ┌─────────┴─────────┐
             |                   |
         User Interface      Data Layer
             |                   |
       ┌─────┼──────┐       ┌────┴─────┐
       |     |      |       |          |
   Dashboard AI Chat Shipments  Demo Data  API Services
       |     |      |       |          |
       └─────┼──────┘       └────┬─────┘
             |                   |
       Recovery Workflows   Persistence /
             |              API Integration
             |                   |
             └─────────┬─────────┘
                       |
              Analytics & Insights
```

The frontend is designed to support future integration with backend services, AI providers, and logistics systems.

---

## 🧰 Technology Stack

The final technology list should reflect the actual dependencies in the repository.

| Category | Technology |
|---|---|
| Frontend Framework | React |
| Programming Language | TypeScript |
| Build Tool | Vite, if used by the project |
| Styling | Verify against project dependencies |
| Charts | Verify against project dependencies |
| Icons | Verify against project dependencies |
| Data Handling | Existing frontend service layer |
| Persistence | Existing configured implementation |
| Deployment | Netlify |

---

## 📁 Project Structure

```text
RESQ-AI/
│
├── README.md
├── .gitignore
├── .env.example
│
├── docs/
│
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── index.html
    ├── vite.config.ts
    │
    ├── public/
    │
    └── src/
        ├── components/
        ├── pages/
        ├── services/
        ├── hooks/
        ├── assets/
        ├── styles/
        ├── types/
        └── main.tsx
```

*Update this structure to match the final source repository.*

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- Git
- Visual Studio Code (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/NANDHINI-1808/OPEN-AI-.git
cd OPEN-AI-
```

### 2. Navigate to Frontend

```bash
cd frontend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Development Server

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### 5. Create Production Build

```bash
npm run build
```

Use the actual output directory generated by the project's build configuration.

---

## 🖱️ Application Usage

1. Open the RESQ AI dashboard.
2. Explore the overview and shipment activity.
3. Navigate to AI Conversations.
4. Select a customer conversation.
5. Review the AWB, NDR reason, and customer details.
6. Explore multilingual conversation scenarios.
7. Use suggested replies and recovery workflow interfaces.
8. Review the resolution summary.
9. Explore NDR Management and Analytics.
10. Review reminders, customer information, and activity logs.

---

## 📊 Challenge Dataset Context

The India AI Open challenge includes NDR events and sample customer conversations.

| Dataset | Available Records |
|---|---:|
| NDR Events | 2,000 |
| Sample Conversations | 300 |

The supplied challenge context includes COD deliveries and multiple NDR failure categories.

The dataset supports the problem context and the design of delivery recovery scenarios.

*Dataset ingestion and evaluation results should only be claimed when verified in the submitted implementation.*

---

## 🧪 Demo Mode & Data Integrity

RESQ AI can demonstrate its frontend experience when backend services are unavailable.

In demo mode:
- Sample records are clearly identified as demonstration data.
- Simulated AI responses are not presented as live AI-generated results.
- Interactive recovery actions demonstrate the intended workflow.
- Simulated actions are not represented as confirmed logistics operations.
- Backend connection status remains transparent.

A real delivery reschedule or TMS update must only be reported as successful after confirmation from the relevant integration.

---

## 🔐 Security & Reliability

The frontend should follow these principles:

- Never expose API keys or private credentials.
- Keep environment-specific configuration separate.
- Avoid committing `.env` files.
- Validate user inputs.
- Handle API failures gracefully.
- Display clear connection and error states.
- Avoid presenting simulated information as live operational data.

---

## 🚀 Deployment

The frontend is intended for deployment through Netlify.

Deployment configuration must match the actual project framework and build output.

| Configuration | Value |
|---|---|
| Hosting Platform | Netlify |
| Base Directory | `frontend` if the app is located there |
| Build Command | `npm run build` |
| Publish Directory | Verify actual build output |
| Environment Variables | Configure as required |

**Note:** Netlify frontend hosting does not automatically deploy a separate persistent backend or AI service.

---

## 🧗 Challenges & Design Decisions

| Challenge | Design Approach |
|---|---|
| Fragmented NDR workflows | Unified shipment and NDR workspace |
| Customer communication barriers | Multilingual conversation experience |
| Repetitive manual follow-ups | Structured recovery workflow interfaces |
| Lack of delivery visibility | Centralized dashboard and analytics |
| Backend availability during demonstrations | Clearly labelled frontend demo mode |
| Trust in recovery outcomes | Transparent distinction between simulated and confirmed actions |

---

## 🔮 Future Enhancements

- Live multilingual LLM integration.
- Persistent backend-powered conversations.
- Real-time logistics/TMS integration.
- Automated delivery retry scheduling.
- Production-grade customer notifications.
- Official dataset ingestion and evaluation.
- Advanced NDR recovery analytics.
- Role-based access control.
- Automated end-to-end testing.

---

## 🎯 Project Vision

RESQ AI aims to make e-commerce delivery recovery smarter, more transparent, and more customer-centric.

By combining multilingual conversational experiences with structured NDR workflows, the platform demonstrates how AI-assisted logistics solutions can help transform failed delivery attempts into meaningful recovery opportunities.

---

## 🏆 Challenge

**India AI Open — Round 2**

**Track:** Forward Deployed Engineer

**Project:** RESQ AI — Intelligent NDR Rescue & RTO Prevention Platform

---

## 👩‍💻 Author

**Nandhini Murugesan**

GitHub: [NANDHINI-1808](https://github.com/NANDHINI-1808)

LinkedIn: [Nandhini Murugesan](https://www.linkedin.com/in/nandhini-murugesan-5bb97a379/)

---

*Built with a focus on intelligent logistics, customer experience, and practical AI-powered delivery recovery.*
