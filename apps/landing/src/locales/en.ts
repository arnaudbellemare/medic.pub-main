// locales/en.ts
export default {
    header: {
      home: 'Home',
      product: 'Product',
      features: 'Features',
      checklist: 'Checklist',
      faq: 'FAQ',
      contact: 'Contact',
      signup: 'Sign up',
      login: 'Login'
    },
    meta: {
      title: 'Medic.pub | Hospital Operating Layer',
      description: 'Coordinate admissions, clinical handoffs, billing, insurance, ERP sync, and patient access in one hospital operations layer.',
      keywords1: 'Medic.pub',
      keywords2: 'Hospital management',
      keywords3: 'Healthcare operations',
      keywords4: 'Admissions',
      keywords5: 'Clinical handoffs',
      keywords6: 'Medical records',
      keywords7: 'Billing',
      keywords8: 'Insurance claims',
      keywords9: 'Patient portal',
      keywords10: 'ERP sync',
      keywords11: 'Odoo',
      keywords12: 'Hospital information system',
      keywords13: 'Care coordination',
      keywords14: 'Governance',
    },
    hero: {
      title: 'Your Health, Secure and Accessible Anywhere.',
      description: 'Let Medic.pub give you secure, effortless access to all your medical documents — prescriptions, test results, and visit records — stored on the blockchain and always in your control.',
      buttonText: 'Try for free'
    },
    sponsors: {
      title: 'Trusted by patients, families, and healthcare professionals'
    },
    product: {
      title: 'How Medic.pub empowers patients and families',
      description: 'Medic.pub is your personal health data hub — built for individuals and families, not just medical institutions. Access, manage, and share all your medical documents — prescriptions, test results, consultations — securely and privately, from anywhere. Your data stays yours, always.',
      features: {
        allRecords: {
          title: 'All Your Medical Records, One Place',
          description: 'Access, manage, and share all your medical documents — prescriptions, test results, consultations — securely and privately, from anywhere. Your data stays yours, always.'
        },
        blockchain: {
          title: 'Powered by Blockchain Security',
          description: 'Enjoy unmatched transparency and protection. Your data is encrypted, traceable, and tamper-proof.'
        },
        family: {
          title: 'Family Profiles Made Simple',
          description: 'Manage multiple health profiles from one account — whether it\'s your children, partner, or parents.'
        }
      }
    },
    checklist: {
      title: 'We make your life easier',
      item1: 'No more digging through emails or PDFs to find test results',
      item2: 'Everything about your health is finally in one place',
      item3: 'Your family\'s records? One login, total peace of mind',
      item4: 'Clear history of who accessed your data (no more guessing)',
      item5: 'You\'re in control'
    },
    faq: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'We know health data can feel complicated. That\'s why we\'ve made Medic.pub as clear and transparent as possible — here\'s what you need to know.',
      question1: 'How is my data secured ?',
      answer1: 'Your data is encrypted, stored securely, and protected by blockchain technology — making it tamper-proof and traceable. No one can alter or delete your data without your knowledge.',
      question2: 'Is Medic.pub free to use ?',
      answer2: 'Yes. Medic.pub is completely free for patients – no hidden fees, ever.',
      question3: 'Who can access my medical documents ?',
      answer3: 'Only you and the people you explicitly authorise (e.g. a doctor or a family member) can view your documents.',
      question4: 'Do doctors use Medic.pub too ?',
      answer4: 'Absolutely. Physicians can create a verified account to upload, sign and consult your files with your consent.',
      question5: 'Can I add my family members ?',
      answer5: 'Yes – create profiles for your children or relatives so their records live under one secure login.'
    },
    cta: {
      title: 'Are you a doctor or medical professional?',
      description: 'If you\'re a doctor, nurse, or health practitioner and want to contribute or test our tools — we\'d love to hear from you.',
      signUp: 'Sign up',
      login: 'Login'
    },
    landingTail: {
      title: 'What users say about Medic.pub',
      description: 'Everything you need to store, access, and manage your medical documents — with full control and peace of mind.',
      testimonial: {
        text: 'Medic.pub helped me organize my health records in one place. I no longer worry about losing prescriptions or test results — it\'s all right there.',
        author: 'Sarah L., Montreal'
      },
      form: {
        title: 'Get Started',
        email: 'Email',
        emailPlaceholder: 'Enter your email',
        subject: 'Subject',
        subjectPlaceholder: 'Subject of your message',
        message: 'Message',
        messagePlaceholder: 'Your Message',
        submitButton: 'Request Demo'
      }
    },
    features: {
      title: "Features designed for your peace of mind",
      description: "We offer powerful tools to help you access, manage, and secure your medical records with ease.",
      loginButton: "Login",
      feature1: {
        title: "Access your medical records",
        description: "Know exactly who accessed your data, when, and why — total visibility and control."
      },
      feature2: {
        title: "Personal Health Dashboard",
        description: "Easily view your prescriptions, appointments, and test results — all in one place, at a glance."
      },
      feature3: {
        title: "User-friendly family profiles",
        description: "Manage multiple health profiles from a single account — your children, partner, or elderly parents."
      }
    },
    footer: {
      tagline: 'Get started and try our product',
      navigation: 'Navigation',
      needHelp: 'Need help ?',
      privacyPolicy: 'Privacy Policy',
      termsConditions: 'Terms & Conditions',
      copyright: '© 2025 Medic.pub. All rights reserved.',
      termsAndConditions: 'Terms and Conditions'
    }
  } as const;
