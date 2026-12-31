// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// A made-up person, used by the tests and the screenshots
export const sampleDocument = {
  basics: {
    name: 'Zoë Müller-Łukasz',
    label: 'Product designer',
    email: 'zoe@example.org',
    phone: '+44 20 7946 0000',
    url: 'https://zoe.example.org',
    summary:
      'Designer with eight years’ experience turning complicated services into simple ones. Happiest working next to researchers and developers.',
    location: { city: 'Leeds', region: '', countryCode: 'UK' },
    profiles: [{ network: 'GitHub', username: 'zoe-example', url: 'https://github.com/zoe-example' }],
  },
  work: [
    {
      name: 'Northway Transport',
      position: 'Senior product designer',
      startDate: '2022-03',
      endDate: '',
      summary: 'Lead designer for ticketing across web and mobile.',
      highlights: [
        'Cut the time to buy a ticket from four minutes to ninety seconds',
        'Built a design system in Figma and Vue used by six teams',
        'Ran monthly accessibility testing with disabled passengers',
      ],
    },
    {
      name: 'Brightleaf Studio',
      position: 'UX designer',
      startDate: '2018-09',
      endDate: '2022-02',
      summary: 'User research and interface design for charities and local councils.',
      highlights: ['Led user research for a housing service', 'Prototyped in Figma and HTML'],
    },
  ],
  education: [
    {
      institution: 'University of Leeds',
      studyType: 'BA',
      area: 'Graphic Design',
      score: 'First',
      startDate: '2015-09',
      endDate: '2018-06',
    },
  ],
  projects: [
    {
      name: 'Open Bus Maps',
      description: 'A free printable map of every bus route in a town.',
      url: 'https://busmaps.example.org',
      startDate: '2020',
      endDate: '2023',
      keywords: ['Vue', 'CSS'],
    },
  ],
  skills: [
    { name: 'User research', level: 'Expert', keywords: ['accessibility testing'] },
    { name: 'Prototyping', level: 'Expert', keywords: ['Figma'] },
    { name: 'Front-end', level: 'Intermediate', keywords: ['Vue', 'HTML', 'CSS'] },
    { name: 'Illustration', level: 'Intermediate', keywords: [] },
  ],
  languages: [
    { language: 'English', fluency: 'Native' },
    { language: 'German', fluency: 'Fluent' },
  ],
};
