# KisanVaani – Day 1 Development Report

**Project:** KisanVaani – A Multilingual Voice Assistant for Farmers
**Hackathon:** Hiyaku Systems Intern Hackathon
**Developer:** Surajit Das
**Day:** Day 1 – Problem Analysis, Requirement Gathering and System Design
**Date:** 4 December 2026

---

## 1. Objective of Day 1

The primary objective of Day 1 was to understand the KisanVaani problem statement, identify the challenges faced by farmers and cooperative staff, and establish a technical foundation for developing a multilingual, AI-powered agricultural advisory assistant.

The focus was on requirement analysis, system architecture, technology selection, data planning, and identifying the safety and privacy requirements necessary for a reliable agricultural assistant.

## 2. Problem Understanding

Farmers often depend on multiple sources to obtain important agricultural information, including:

- Daily agricultural market prices (Mandi).
- Crop health and pest management guidance.
- Fertilizer and agricultural supply availability.
- Government schemes and subsidies.
- Agricultural loans and insurance information.
- Weather forecasts and farming recommendations.
- Cooperative services and expert assistance.

Accessing this information from different platforms can be time-consuming and difficult, particularly for farmers who prefer regional languages.

**Proposed solution:** KisanVaani provides a unified conversational interface where farmers and cooperative staff can access relevant agricultural information through text and voice interactions.

## 3. Requirement Analysis

The initial requirements were divided into the following categories.

### Functional Requirements

1. Multilingual text-based interaction.
2. Voice input for natural communication.
3. Role-based access for farmers, field officers, experts and administrators.
4. Agricultural market price information.
5. Crop advisory and weather-related information.
6. Fertilizer and supply-chain information.
7. Loan, insurance and government scheme information.
8. Source-based answers and expert escalation.
9. Dashboard for role-specific information.
10. Privacy-aware handling of farmer records.

### Non-Functional Requirements

- Reliability and accuracy of information.
- Secure access to personal records.
- Explainable and traceable answers.
- Responsive user interface.
- Maintainable and modular architecture.
- Multilingual accessibility.
- Safe handling of agricultural and financial questions.

## 4. Proposed System Architecture

The initial architecture was planned around a modular, agent-oriented design.

The major components identified were:

1. **Frontend Layer:** User interface for text, voice and role-specific dashboards.
2. **API Layer:** Handles user requests and communication between frontend and backend.
3. **Authentication and Access Layer:** Identifies user roles and checks data permissions.
4. **Safety Layer:** Validates requests before normal processing.
5. **Intent Detection:** Identifies the language, domain and important entities.
6. **Agent Layer:** Routes requests to specialized agricultural agents.
7. **Data Layer:** Retrieves information from structured datasets and knowledge documents.
8. **Response Layer:** Generates answers with supporting sources and escalation information.

### Specialized Agent Planning

| Agent              | Main Responsibility                              |
| ------------------ | ------------------------------------------------ |
| Market Agent       | Mandi prices and market information              |
| Supply Agent       | Fertilizer, inventory and delivery               |
| Finance Agent      | Loans, insurance and financial records           |
| Scheme Agent       | Government schemes and subsidies                 |
| Crop Agent         | Crop health and agricultural guidance            |
| Weather Agent      | Weather information and spray conditions         |
| Cross-Domain Agent | Questions requiring multiple information sources |

## 5. Technology Selection

The following technologies were selected as the foundation of the application.

| Technology             | Purpose                                         |
| ---------------------- | ----------------------------------------------- |
| Next.js 16             | Frontend application and API routes             |
| React 19               | Component-based user interface                  |
| TypeScript             | Type safety and maintainable development        |
| Node.js                | Backend execution environment                   |
| Vitest                 | Automated testing and evaluation                |
| CSV / JSON             | Structured agricultural datasets and feeds      |
| Docker                 | Containerization and deployment                 |
| Browser Web Speech API | Voice input                                     |
| Gemini API (optional)  | Fallback for unsupported agricultural questions |

The initial approach prioritizes deterministic processing, explainability and data-grounded answers instead of depending entirely on generative AI.

## 6. Data Strategy

A data-first approach was selected to reduce the possibility of generating incorrect agricultural or financial information.

The planned data categories included:

- Farmer and staff records.
- Mandi price records.
- Fertilizer and depot inventory.
- Agricultural loan and insurance records.
- Government scheme information.
- Crop and chemical safety information.
- District-level weather information.
- Agricultural knowledge documents.
- Evaluation questions.

CSV and JSON were selected for structured records, while extracted documents would provide additional agricultural and policy knowledge.

**Data integrity principle:** Missing, outdated or unverified information should result in an appropriate caveat or expert escalation rather than an invented answer.

All competition demonstration data is synthetic and must not be treated as real agricultural or financial information.

## 7. AI, Multilingual and Voice Strategy

The application was designed to support English, Hindi, Marathi, Telugu and Tamil input patterns.

The initial language strategy includes:

- Multilingual keyword and pattern detection.
- Language-aware intent identification.
- Regional-language response templates.
- Browser-based speech recognition.
- Browser-based speech synthesis.

A deterministic intent detection approach was preferred for the initial implementation because it provides predictable and testable routing.

An optional LLM fallback was considered for questions that cannot be handled by the local agents. The LLM should not act as an independent source of market prices, chemical doses, loan balances or subsidy figures.

## 8. Safety and Privacy Planning

Agricultural advice can have real-world consequences. Therefore, safety was treated as a core system requirement rather than an optional feature.

The initial safety requirements included:

- Detecting unsafe agricultural chemical requests.
- Preventing excessive chemical dosage recommendations.
- Escalating pesticide mixing requests.
- Validating weather conditions before spray-related guidance.
- Preventing unauthorized access to farmer records.
- Restricting field officers to their assigned districts.
- Preventing disclosure of personal information.
- Detecting prompt-injection attempts.
- Escalating sensitive or uncertain questions to experts.

The system should prioritize safe refusal or escalation whenever sufficient verified information is unavailable.

## 9. Initial Design Decisions

| Design Decision              | Reason                                               |
| ---------------------------- | ---------------------------------------------------- |
| Modular agent architecture   | Easier maintenance and domain separation             |
| Data-first responses         | Reduces unsupported numerical claims                 |
| Rule-based intent detection  | Predictable and explainable routing                  |
| CSV and JSON datasets        | Simple, transparent data management                  |
| Role-based access control    | Protects farmer information                          |
| Safety checks before routing | Prevents unsafe requests from reaching normal agents |
| Automated evaluation         | Measures answer correctness and safety               |
| Docker support               | Simplifies application execution                     |

## 10. Day 1 Deliverables

The Day 1 foundation focused on establishing the following:

- Understanding and analysing the hackathon problem statement.
- Identifying the target users and their requirements.
- Defining the core application modules.
- Planning specialized agricultural agents.
- Selecting the initial technology stack.
- Designing the structured data strategy.
- Establishing multilingual and voice interaction requirements.
- Defining safety and privacy principles.
- Preparing the initial system architecture.
- Identifying evaluation and testing requirements.

## 11. Challenges Identified

During the initial planning, several technical challenges were identified:

1. Handling different Indian languages and mixed-language queries.
2. Ensuring reliable agricultural information from multiple sources.
3. Preventing hallucinated market prices and chemical recommendations.
4. Maintaining privacy across different user roles.
5. Handling incomplete, outdated or inconsistent datasets.
6. Providing meaningful voice interactions.
7. Evaluating answers across different agricultural domains.

These challenges influenced the selection of a modular, data-grounded and safety-first architecture.

## 12. Future Development Plan

The initial development roadmap was divided into the following stages:

- **Day 1:** Problem understanding, requirement analysis, technology selection and system architecture.
- **Subsequent Development:** Implementing the frontend, backend services, specialized agents and data integration.
- **Testing Phase:** Validating domain routing, multilingual interactions, privacy controls and safety rules.
- **Final Phase:** Improving the user experience, evaluating the system and preparing the application for demonstration.

## 13. Conclusion

Day 1 established the technical and conceptual foundation for KisanVaani.

The main design principle was to develop an agricultural assistant that is not only multilingual and conversational but also reliable, explainable, privacy-aware and safety-first.

The proposed modular architecture, specialized agent approach, structured data strategy and evaluation methodology provide a foundation for the subsequent implementation stages.

**Project:** KisanVaani
**Developer:** Surajit Das
**Hackathon:** Hiyaku Systems Intern Hackathon
