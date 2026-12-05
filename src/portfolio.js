export const portfolio = {
  work: {
    title: 'Selected projects',
    kicker: '01 / THE HANGAR',
    description: 'Open a project to see the engineering behind it and try a short browser demo.',
    projects: [
      {
        name: 'POS System',
        demo: 'pos',
        category: 'C# · MySQL',
        icon: '▦',
        color: '#c8adf3',
        description: 'A point-of-sale system that connects inventory and billing with a MySQL database. I built it in C# to cover the full workflow from tracking stock to generating bills.',
        highlights: ['Inventory and billing share a MySQL database.', 'The stock-to-sale flow connects product records to a customer bill.'],
      },
      {
        name: 'Mini Uber',
        demo: 'dispatch',
        category: 'C++ · Data structures and algorithms',
        icon: '≈',
        color: '#ffab8d',
        description: 'A ride-sharing prototype that uses unordered_map for average constant-time lookups and merge sort for O(n log n) sorting.',
        highlights: ['A hash map supports lookup by ID.', 'Merge sort ranks records in O(n log n) time.'],
      },
      {
        name: 'Hotel Management',
        demo: 'hotel',
        category: 'C++ · Object-oriented programming',
        icon: '✦',
        color: '#f7ce93',
        description: 'A modular hotel booking system built with inheritance and encapsulation to organize booking logic.',
        highlights: ['Inheritance helps organize related booking entities.', 'Encapsulation keeps reservation logic behind clear interfaces.'],
      },
    ],
  },
  about: {
    kicker: '02 / THE OBSERVATORY',
    title: 'Hi, I’m Hassan.',
    paragraphs: [
      'I’m Hassan Zia, a software engineering student at Air University. I build academic projects with C++, C#, and SQL, and enjoy working through how to structure data and organize application logic.',
    ],
    background: [
      {
        title: 'Education',
        text: 'BS Software Engineering, Air University · Expected 2028. Coursework includes data structures and algorithms, object-oriented programming, database systems, and software architecture.',
      },
      {
        title: 'Certification',
        text: 'Project Management · Coursera',
      },
      {
        title: 'Experience',
        text: 'Managed sales, inventory, and supplier coordination at a confectionery shop. I also create quiz-based educational content for TikTok.',
      },
    ],
    skills: ['C++', 'Java', 'C#', 'SQL', 'MySQL', 'Data structures', 'OOP', 'Algorithm optimization', 'Complexity analysis', 'GitHub', 'Canva'],
  },
  contact: {
    kicker: '03 / THE TRANSMITTER',
    title: 'Let’s connect.',
    description: 'I’m interested in software engineering internships and opportunities to work on application development. Reach out on LinkedIn.',
    link: {
      label: 'Connect on LinkedIn',
      url: 'https://www.linkedin.com/in/hassan-zia-3731b4348/',
    },
  },
};
