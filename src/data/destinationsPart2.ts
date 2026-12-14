import type { Destination } from '../types';

export const DESTINATIONS_PART_2: Destination[] = [
  {
    id: 4,
    yearLabel: '1781–1786',
    locationTitle: 'The United States, 1781–1786',
    subtitle: 'A Government in Trouble',
    backgroundPath: 'assets/backgrounds/bg_1786_confederation.png',
    atmosphere: 'dusk',
    arrivalNarrative:
      'America won the war, but the Articles of Confederation are too weak! Tap the markers to investigate.',
    chronoBlunder: {
      blunderText:
        'WARNING! My circuits say the Articles of Confederation gave the President WAY too much power to tax!',
      correctionPrompt: 'CHRONO-9 has it backwards! Fix the glitch:',
      options: [
        {
          label: 'No! There was NO President and NO power to tax—Congress was too weak!',
          isCorrect: true,
          chronoReply:
            'BEEP! Fixed! Under the Articles, Congress couldn’t tax, manage trade, or enforce laws!',
        },
        {
          label: 'Yes, the Articles created a powerful king.',
          isCorrect: false,
          chronoReply:
            'ERROR! States feared a king, so they gave Congress almost no power! Try again.',
        },
      ],
    },
    hotspots: [
      {
        id: 'd4_crisis_sim',
        title: 'Confederation Crisis Desk',
        shortLabel: 'Solve 4 Crises',
        icon: '⚠️',
        xPercent: 60,
        yPercent: 48,
        speakerName: 'John Dickinson & James Madison',
        speakerRole: 'Crisis Simulator',
        unlocksDocs: ['articles_confederation'],
        challenge: {
          type: 'crisis_sim',
          intro: 'Run Congress under the Articles! See what happens when 4 crises hit.',
          scenarios: [
            {
              title: 'Crisis 1: War Debt',
              year: '1783',
              situation: 'America owes millions to soldiers. How can Congress raise money?',
              options: [
                {
                  label: 'Politely ask states—Congress cannot collect taxes.',
                  isCorrect: true,
                  outcome: 'Right! Congress had NO power to tax, and states paid little.',
                },
                {
                  label: 'Send federal tax collectors everywhere.',
                  isCorrect: false,
                  outcome: 'Blocked! The Articles banned Congress from taxing.',
                },
              ],
            },
            {
              title: 'Crisis 2: Trade Battles',
              year: '1785',
              situation: 'States tax each other’s firewood and crops. Can Congress stop it?',
              options: [
                {
                  label: 'No—Congress cannot regulate trade between states.',
                  isCorrect: true,
                  outcome: 'Right! States acted like 13 rival countries.',
                },
                {
                  label: 'Ask the U.S. President to ban it.',
                  isCorrect: false,
                  outcome: 'No luck! There was NO President under the Articles.',
                },
              ],
            },
            {
              title: 'Crisis 3: Weak Defense',
              year: '1785',
              situation: 'Foreign ships threaten U.S. trade. Why can’t Congress build a defense?',
              options: [
                {
                  label: 'Congress cannot force states to send troops or money.',
                  isCorrect: true,
                  outcome: 'Right! Without tax or enforcement power, defense was tough.',
                },
                {
                  label: 'Congress already owns a giant federal navy.',
                  isCorrect: false,
                  outcome: 'Nope! Congress lacked steady money and enforcement power.',
                },
              ],
            },
            {
              title: 'Crisis 4: State Disputes',
              year: '1786',
              situation: 'States argue over borders and print different money. Why can’t courts fix it?',
              options: [
                {
                  label: 'No national courts—and changing the Articles takes all 13 states!',
                  isCorrect: true,
                  outcome: 'Right! Needing all 13 states made fixing the Articles nearly impossible.',
                },
                {
                  label: 'The U.S. Supreme Court settles it immediately.',
                  isCorrect: false,
                  outcome: 'There was no Supreme Court until the U.S. Constitution!',
                },
              ],
            },
          ],
          closingNote:
            'Takeaway: The Articles helped win the war, but America needed a stronger national government.',
        },
      },
      {
        id: 'd4_shays_rebellion',
        title: 'Courthouse Steps (1786)',
        shortLabel: 'Talk to Shays & Washington',
        icon: '🔥',
        xPercent: 24,
        yPercent: 56,
        speakerName: 'Daniel Shays & George Washington',
        speakerRole: '1786 Wake-Up Call',
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'Daniel Shays',
              role: 'Veteran & Farmer (1786)',
              avatarEmoji: '🌾',
              avatarColor: '#9c4221',
              text: 'I fought for freedom, yet crushing debts are taking our farms! Farmers marched to shut down the courts.',
              options: [
                {
                  label: 'Why couldn’t Congress step in to help you?',
                  response: 'Congress is broke! Under the Articles, they have no money and no power to fix our crisis!',
                  speaker: 'Daniel Shays',
                  feedback: 'The weak Articles left both farmers and leaders frustrated.',
                  advances: true,
                },
                {
                  label: 'What did you hope shutting the courts would do?',
                  response: 'Stop judges from taking our land until lawmakers helped struggling veterans!',
                  speaker: 'Daniel Shays',
                  feedback: 'Shays’ Rebellion shocked leaders across all 13 states.',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'George Washington',
              role: 'Mount Vernon (1786)',
              avatarEmoji: '🎖️',
              avatarColor: '#2c5282',
              text: 'Unrest broke out in Massachusetts and Congress was helpless! What does this crisis tell us, traveler?',
              authenticQuote: {
                text: '"There are combustibles in every State, which a spark might set fire to."',
                citation: 'George Washington (1786)',
              },
              options: [
                {
                  label: 'America needs a stronger national government—call a convention!',
                  response: 'Exactly! I will head to Philadelphia in 1787 to help fix this!',
                  speaker: 'George Washington',
                  isCorrect: true,
                  feedback: 'Shays’ Rebellion sparked the Constitutional Convention!',
                  advances: true,
                },
                {
                  label: 'Do nothing—the Articles work with zero problems.',
                  response: 'Not at all! Congress couldn’t even keep order during an emergency.',
                  speaker: 'George Washington',
                  isCorrect: false,
                  feedback: 'Think about why Washington was so worried in 1786.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd4_religious_freedom',
        title: 'Virginia Assembly Dispatch',
        shortLabel: 'Talk to Jefferson & Madison',
        icon: '🕊️',
        xPercent: 80,
        yPercent: 60,
        speakerName: 'Thomas Jefferson & James Madison',
        speakerRole: 'Religious Freedom (1786)',
        unlocksDocs: ['va_statute_religion'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'Thomas Jefferson',
              role: 'Virginia Statute for Religious Freedom',
              avatarEmoji: '🪶',
              avatarColor: '#2b6cb0',
              text: 'In 1786, James Madison helped pass my law for religious freedom! Ask me why I’m so proud of it.',
              authenticQuote: {
                text: '"No man shall be compelled to frequent or support any religious worship... all men shall be free to profess... their opinion in matters of religion."',
                citation: 'Virginia Statute for Religious Freedom (1786)',
              },
              options: [
                {
                  label: 'What did your law change in Virginia?',
                  response: 'It ended taxes for one official church—people can choose their own faith freely!',
                  speaker: 'Thomas Jefferson',
                  feedback: 'Jefferson even had this law carved on his tombstone!',
                  advances: true,
                },
                {
                  label: 'Did this idea help the U.S. Constitution later?',
                  response: 'Yes! It directly inspired the First Amendment’s freedom of religion!',
                  speaker: 'Thomas Jefferson',
                  feedback: 'The 1786 statute shaped the First Amendment!',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'James Madison',
              role: 'Virginia Legislator (1786)',
              avatarEmoji: '📖',
              avatarColor: '#3b5998',
              text: 'Quick check! What big principle did Jefferson’s 1786 law establish?',
              options: [
                {
                  label: 'Freedom of religion—government cannot force anyone’s faith!',
                  response: 'Yes! Faith must always be a free personal choice!',
                  speaker: 'James Madison',
                  isCorrect: true,
                  feedback: 'Inspired the First Amendment in the Bill of Rights!',
                  advances: true,
                },
                {
                  label: 'Every state must pick one official church paid by taxes.',
                  response: 'No—that’s the old rule this law ended!',
                  speaker: 'James Madison',
                  isCorrect: false,
                  feedback: 'No one can be forced to support a church.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
    ],
    artifactName: 'The Lantern of Conscience',
    artifactDescription: 'Marks lessons learned and religious freedom.',
    passwordClueWord: 'STAND',
    passwordClueReflection:
      'America needed a stronger union to STAND together.',
  },
  {
    id: 5,
    yearLabel: '1787–1788',
    locationTitle: 'Philadelphia, 1787–1788',
    subtitle: 'The Constitutional Convention',
    backgroundPath: 'assets/backgrounds/bg_1787_convention.png',
    atmosphere: 'sunbeams',
    arrivalNarrative:
      'Blazing summer inside Independence Hall! Tap the markers to help 55 delegates build the Constitution.',
    chronoBlunder: {
      blunderText:
        'EASY PEASY! All 55 delegates agreed on the Constitution in ten minutes with ZERO arguments!',
      correctionPrompt: 'Tell CHRONO-9 what really happened:',
      options: [
        {
          label: 'They debated all summer and used tough compromises!',
          isCorrect: true,
          chronoReply:
            'FOUR MONTHS of debate?! Fixed! Compromise saved the Convention in 1787!',
        },
        {
          label: 'They copied Magna Carta word for word before lunch.',
          isCorrect: false,
          chronoReply:
            'BZZZT! It was a brand-new plan forged through months of debate!',
        },
      ],
    },
    hotspots: [
      {
        id: 'd5_plans_compromises',
        title: 'Convention Debate Floor',
        shortLabel: 'Plans & Compromises',
        icon: '🏛️',
        xPercent: 25,
        yPercent: 56,
        speakerName: 'Madison, Paterson & Sherman',
        speakerRole: 'Compromise Quiz',
        unlocksDocs: ['virginia_plan', 'new_jersey_plan'],
        challenge: {
          type: 'quiz',
          intro: 'Big states and small states are stuck! Solve 3 key 1787 debates.',
          questions: [
            {
              prompt: '1. How did the Virginia Plan and New Jersey Plan clash?',
              options: [
                {
                  label: 'Virginia: votes by population. New Jersey: equal votes for every state.',
                  isCorrect: true,
                  feedback: 'Spot on! Big states wanted population; small states wanted equal votes.',
                },
                {
                  label: 'Virginia wanted a king; New Jersey wanted zero states.',
                  isCorrect: false,
                  feedback: 'They clashed over how states got votes in Congress!',
                },
              ],
            },
            {
              prompt: '2. How did the Great Compromise break the tie?',
              options: [
                {
                  label: 'Two houses: House (by population) + Senate (2 equal senators per state).',
                  isCorrect: true,
                  feedback: 'Yes! Both big and small states got a fair voice!',
                },
                {
                  label: 'Only the three biggest states get to vote.',
                  isCorrect: false,
                  feedback: 'The Great Compromise built TWO houses in Congress.',
                },
              ],
            },
            {
              prompt: '3. What did the Three-Fifths Compromise do?',
              options: [
                {
                  label: 'Counted 3/5 of enslaved people for state votes & taxes—an injustice that denied them freedom.',
                  isCorrect: true,
                  feedback: 'Accurate. It stayed until the Civil War and 13th & 14th Amendments.',
                },
                {
                  label: 'Freed three-fifths of enslaved people in 1787.',
                  isCorrect: false,
                  feedback: 'No—it did NOT free anyone. It counted 3/5 for state representation.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd5_branches_checks',
        title: 'Architecture of Power',
        shortLabel: 'Sort 3 Branches',
        icon: '⚙️',
        xPercent: 50,
        yPercent: 44,
        speakerName: 'James Madison',
        speakerRole: '3 Branches Sorting Game',
        unlocksDocs: ['us_constitution'],
        challenge: {
          type: 'sort_buckets',
          intro: 'Split power across 3 branches so no single leader becomes a tyrant!',
          instruction: 'Sort each power into the right branch:',
          buckets: [
            { id: 'legislative', label: 'Legislative', sub: 'Congress (Makes)' },
            { id: 'executive', label: 'Executive', sub: 'President (Enforces)' },
            { id: 'judicial', label: 'Judicial', sub: 'Courts (Interprets)' },
          ],
          items: [
            {
              id: 'b1',
              label: 'Writes laws, sets taxes, and can override a veto',
              correctBucket: 'legislative',
              explanation: 'Congress makes laws and checks the President!',
            },
            {
              id: 'b2',
              label: 'Enforces federal laws, leads the military, and can veto bills',
              correctBucket: 'executive',
              explanation: 'The President enforces laws and can veto!',
            },
            {
              id: 'b3',
              label: 'Interprets the Constitution and settles state disputes',
              correctBucket: 'judicial',
              explanation: 'Federal courts interpret laws!',
            },
            {
              id: 'b4',
              label: 'Picks federal judges and makes treaties',
              correctBucket: 'executive',
              explanation: 'The President nominates judges (Senate confirms)!',
            },
            {
              id: 'b5',
              label: 'Approves federal budgets and confirms appointments',
              correctBucket: 'legislative',
              explanation: 'Congress checks the other branches!',
            },
          ],
          successFeedback: 'Power balanced! You mastered Separation of Powers!',
        },
      },
      {
        id: 'd5_preamble',
        title: 'Gouverneur Morris’s Desk',
        shortLabel: '6 Preamble Goals',
        icon: '📜',
        xPercent: 74,
        yPercent: 58,
        speakerName: 'Gouverneur Morris',
        speakerRole: 'Preamble Match Game',
        challenge: {
          type: 'match',
          intro: 'Match all 6 goals of the Preamble: "We the People..."',
          instruction: 'Tap a phrase on the left, then its meaning on the right.',
          pairs: [
            {
              id: 'p1',
              leftLabel: 'Form a more perfect Union',
              rightId: 'rp1',
              rightLabel: 'Unite the states stronger than before',
              explanation: 'Brought rival states together!',
            },
            {
              id: 'p2',
              leftLabel: 'Establish Justice',
              rightId: 'rp2',
              rightLabel: 'Create fair laws and courts for all',
              explanation: 'Kept disputes fair.',
            },
            {
              id: 'p3',
              leftLabel: 'Ensure domestic Tranquility',
              rightId: 'rp3',
              rightLabel: 'Keep peace and order at home',
              explanation: 'Prevented unrest like Shays’ Rebellion.',
            },
            {
              id: 'p4',
              leftLabel: 'Provide for the common defense',
              rightId: 'rp4',
              rightLabel: 'Protect the whole nation together',
              explanation: 'Kept the country safe.',
            },
            {
              id: 'p5',
              leftLabel: 'Promote the general Welfare',
              rightId: 'rp5',
              rightLabel: 'Support the well-being of citizens',
              explanation: 'Helped the nation thrive.',
            },
            {
              id: 'p6',
              leftLabel: 'Secure the Blessings of Liberty',
              rightId: 'rp6',
              rightLabel: 'Protect freedom for today and the future',
              explanation: 'Guarded liberty for future generations!',
            },
          ],
          successFeedback: 'All 6 Preamble goals unlocked!',
        },
      },
      {
        id: 'd5_ratification',
        title: 'Ratification Debate Hall',
        shortLabel: 'Talk to Franklin, Henry & Madison',
        icon: '🗣️',
        xPercent: 50,
        yPercent: 68,
        speakerName: 'Franklin, Henry & Madison',
        speakerRole: 'Ratification Talks (1787–1788)',
        unlocksDocs: ['federalist_papers'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'Benjamin Franklin',
              role: 'Elder Statesman (1787)',
              avatarEmoji: '👓',
              avatarColor: '#6b46c1',
              text: 'We just finished signing the Constitution! A citizen outside asked what kind of government we built. Want to hear my famous reply?',
              options: [
                {
                  label: 'Dr. Franklin, did you build a monarchy or a republic?',
                  response: 'A republic—if you can keep it! Citizens must stay informed and involved!',
                  speaker: 'Benjamin Franklin',
                  feedback: 'Franklin reminded Americans that democracy depends on active citizens!',
                  advances: true,
                },
                {
                  label: 'Is the Constitution 100% perfect?',
                  response: 'Nothing human is perfect, my young friend—that is why we added a way to amend it!',
                  speaker: 'Benjamin Franklin',
                  feedback: 'The amendment process lets the Constitution grow and improve!',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'Patrick Henry',
              role: 'Anti-Federalist Leader (1788)',
              avatarEmoji: '🔥',
              avatarColor: '#9b2c2c',
              text: 'Hold on! This new government looks too strong—where is a written Bill of Rights protecting our freedoms?!',
              options: [
                {
                  label: 'Mr. Henry, what freedoms are you most worried about?',
                  response: 'Free speech, jury trials, and religious liberty! Put them in writing!',
                  speaker: 'Patrick Henry',
                  feedback: 'Anti-Federalists pushed hard for a written Bill of Rights.',
                  advances: true,
                },
                {
                  label: 'Don’t checks and balances already limit power?',
                  response: 'Checks help, traveler, but I won’t trust government without written rights!',
                  speaker: 'Patrick Henry',
                  feedback: 'Both sides debated openly across the states.',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'Alexander Hamilton & James Madison',
              role: 'Federalist Papers Authors',
              avatarEmoji: '✍️',
              avatarColor: '#2b6cb0',
              text: 'We wrote 85 Federalist Papers to explain checks and balances. How should we win over states that agree with Mr. Henry?',
              authenticQuote: {
                text: '"Ambition must be made to counteract ambition... If men were angels, no government would be necessary."',
                citation: 'James Madison, Federalist No. 51',
              },
              options: [
                {
                  label: 'Promise to add a Bill of Rights right after ratification!',
                  response: 'Brilliant! That promise won over key states in 1788!',
                  speaker: 'James Madison',
                  isCorrect: true,
                  feedback: 'Strong Constitution + Bill of Rights = American democracy!',
                  advances: true,
                },
                {
                  label: 'Ban Anti-Federalists from speaking.',
                  response: 'Never! Open debate is how free people make decisions.',
                  speaker: 'Alexander Hamilton',
                  isCorrect: false,
                  feedback: 'Think of the famous promise Federalists made.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
    ],
    artifactName: 'The Rising Sun Medallion',
    artifactDescription: 'Honors compromise and "We the People."',
    passwordClueWord: 'UNITED',
    passwordClueReflection:
      'Compromise forged a Constitution to keep the states UNITED.',
  },
  {
    id: 6,
    yearLabel: '1789–1791',
    locationTitle: 'United States, 1789–1791',
    subtitle: 'The Rights of a Nation',
    backgroundPath: 'assets/backgrounds/bg_1791_billofrights.png',
    atmosphere: 'dawn',
    arrivalNarrative:
      'Dawn over Federal Hall! Tap the markers to see President Washington and James Madison deliver the Bill of Rights.',
    chronoBlunder: {
      blunderText:
        'FINAL SCAN! My circuits say the Bill of Rights was written in 1776 and only has THREE amendments!',
      correctionPrompt: 'One last time—fix CHRONO-9:',
      options: [
        {
          label: 'No! Madison proposed it in 1789, and states ratified the FIRST TEN in 1791!',
          isCorrect: true,
          chronoReply:
            'WOOHOO! Fixed! Proposed 1789, first TEN amendments ratified in 1791!',
        },
        {
          label: 'King George III sent it as a gift in 1783.',
          isCorrect: false,
          chronoReply:
            'BZZZT! King George III definitely didn’t write our Bill of Rights!',
        },
      ],
    },
    hotspots: [
      {
        id: 'd6_madison_promise',
        title: 'Federal Hall Steps',
        shortLabel: 'Talk to Washington & Madison',
        icon: '🏛️',
        xPercent: 48,
        yPercent: 48,
        speakerName: 'George Washington & James Madison',
        speakerRole: 'The Bill of Rights (1789–1791)',
        unlocksDocs: ['bill_of_rights'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'George Washington',
              role: 'First U.S. President (1789)',
              avatarEmoji: '🎖️',
              avatarColor: '#2c5282',
              text: 'Welcome to the First Congress! I urged lawmakers to keep our promise and add written rights. Ask me anything!',
              options: [
                {
                  label: 'Mr. President, why add amendments so soon?',
                  response: 'Keeping our promise to the states builds trust in our new Constitution!',
                  speaker: 'George Washington',
                  feedback: 'Washington backed the Bill of Rights from day one!',
                  advances: true,
                },
                {
                  label: 'Who is leading the Bill of Rights in Congress?',
                  response: 'Representative James Madison—he drew right from Virginia’s Declaration of Rights!',
                  speaker: 'George Washington',
                  feedback: 'Madison introduced the amendments in 1789.',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'James Madison',
              role: 'Architect of the Bill of Rights',
              avatarEmoji: '📖',
              avatarColor: '#2b6cb0',
              text: 'By 1791, the states ratified ten amendments! Tell me—what is the Bill of Rights’ main job?',
              authenticQuote: {
                text: '"A bill of rights is what the people are entitled to against every government on earth."',
                citation: 'Thomas Jefferson to James Madison',
              },
              options: [
                {
                  label: 'Protect individual freedoms and limit government power!',
                  response: 'Exactly! Now test all ten amendments in action!',
                  speaker: 'James Madison',
                  isCorrect: true,
                  feedback: 'The Bill of Rights guards personal liberties!',
                  advances: true,
                },
                {
                  label: 'Erase the Constitution and go back to the Articles.',
                  response: 'Not at all! It strengthened the Constitution by protecting citizens.',
                  speaker: 'James Madison',
                  isCorrect: false,
                  feedback: 'The Bill of Rights adds written protections for liberty.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd6_amendments_1_5',
        title: 'The Printing Press (1–5)',
        shortLabel: 'Match Amendments 1–5',
        icon: '📰',
        xPercent: 18,
        yPercent: 56,
        speakerName: 'Broadside Printer',
        speakerRole: 'Amendments 1–5 Match',
        challenge: {
          type: 'match',
          intro: 'Match Amendments 1–5 to the freedoms they protect!',
          instruction: 'Tap an amendment on the left, then its protection on the right.',
          pairs: [
            {
              id: 'a1',
              leftLabel: '1st Amendment',
              rightId: 'ra1',
              rightLabel: 'Religion, speech, press, assembly, and petition',
              explanation: 'Five core freedoms of expression and faith!',
            },
            {
              id: 'a2',
              leftLabel: '2nd Amendment',
              rightId: 'ra2',
              rightLabel: 'Right to keep and bear arms',
              explanation: 'Addresses militias and bearing arms.',
            },
            {
              id: 'a3',
              leftLabel: '3rd Amendment',
              rightId: 'ra3',
              rightLabel: 'No forced housing of soldiers in peacetime',
              explanation: 'Answered the 1776 complaint about British troops!',
            },
            {
              id: 'a4',
              leftLabel: '4th Amendment',
              rightId: 'ra4',
              rightLabel: 'No unreasonable searches; warrants needed',
              explanation: 'Protects privacy of homes and belongings!',
            },
            {
              id: 'a5',
              leftLabel: '5th Amendment',
              rightId: 'ra5',
              rightLabel: 'Due process & right to stay silent',
              explanation: 'Guarantees fair legal steps!',
            },
          ],
          successFeedback: 'Amendments 1–5 mastered!',
        },
      },
      {
        id: 'd6_amendments_6_10',
        title: 'Civic Ledger (6–10)',
        shortLabel: 'Match Amendments 6–10',
        icon: '⚖️',
        xPercent: 80,
        yPercent: 54,
        speakerName: 'Federal Clerk',
        speakerRole: 'Amendments 6–10 Match',
        challenge: {
          type: 'match',
          intro: 'Match Amendments 6–10 to their protections!',
          instruction: 'Tap an amendment on the left, then its protection on the right.',
          pairs: [
            {
              id: 'a6',
              leftLabel: '6th Amendment',
              rightId: 'ra6',
              rightLabel: 'Speedy, public criminal jury trial & lawyer',
              explanation: 'Keeps criminal trials fair and public!',
            },
            {
              id: 'a7',
              leftLabel: '7th Amendment',
              rightId: 'ra7',
              rightLabel: 'Jury trials in federal civil lawsuits',
              explanation: 'Protects jury trials in property disputes!',
            },
            {
              id: 'a8',
              leftLabel: '8th Amendment',
              rightId: 'ra8',
              rightLabel: 'No unfair fines or cruel punishments',
              explanation: 'Keeps bail and punishments fair!',
            },
            {
              id: 'a9',
              leftLabel: '9th Amendment',
              rightId: 'ra9',
              rightLabel: 'People still have unlisted rights too',
              explanation: 'Listing some rights doesn’t erase others!',
            },
            {
              id: 'a10',
              leftLabel: '10th Amendment',
              rightId: 'ra10',
              rightLabel: 'Extra powers belong to states or the people',
              explanation: 'Limits federal power!',
            },
          ],
          successFeedback: 'All TEN amendments unlocked!',
        },
      },
      {
        id: 'd6_student_scenarios',
        title: 'Rights in Action',
        shortLabel: 'Real-Life Scenarios',
        icon: '🎒',
        xPercent: 52,
        yPercent: 72,
        speakerName: 'CHRONO-9 Civic Simulator',
        speakerRole: 'Apply Rights Today',
        challenge: {
          type: 'quiz',
          intro: 'Pick the right amendment for 3 everyday scenes!',
          questions: [
            {
              prompt: 'Scene 1: Students sign a peaceful petition for a school crosswalk. Which amendment protects them?',
              options: [
                {
                  label: '1st Amendment (Assembly & petition)',
                  isCorrect: true,
                  feedback: 'Right! Citizens of all ages can speak up peacefully!',
                },
                {
                  label: '3rd Amendment (Housing soldiers)',
                  isCorrect: false,
                  feedback: 'Assembly and petition are in the 1st Amendment!',
                },
              ],
            },
            {
              prompt: 'Scene 2: Police want to search a house with no warrant or probable cause. Which amendment protects the family?',
              options: [
                {
                  label: '4th Amendment (No unreasonable searches)',
                  isCorrect: true,
                  feedback: 'Spot on! The 4th protects privacy and homes!',
                },
                {
                  label: '7th Amendment (Civil jury trials)',
                  isCorrect: false,
                  feedback: 'The 4th Amendment shields against unreasonable searches!',
                },
              ],
            },
            {
              prompt: 'Scene 3: Someone accused of a crime asks for a lawyer and speedy jury trial. Which amendment guarantees this?',
              options: [
                {
                  label: '6th Amendment (Criminal trial rights & lawyer)',
                  isCorrect: true,
                  feedback: 'Correct! The 6th guarantees a lawyer and fair jury trial!',
                },
                {
                  label: '10th Amendment (Reserved state powers)',
                  isCorrect: false,
                  feedback: 'Criminal trial rights are in the 6th Amendment!',
                },
              ],
            },
          ],
        },
      },
    ],
    artifactName: 'The Charter of Liberty',
    artifactDescription: 'Unites six centuries of constitutional liberty.',
    passwordClueWord: '★ COMPLETE',
    passwordClueReflection:
      'WE • THE • PEOPLE • STAND • UNITED — ready to power the return lock!',
  },
];
