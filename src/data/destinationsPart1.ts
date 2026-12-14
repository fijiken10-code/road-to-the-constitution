import type { Destination } from '../types';

export const DESTINATIONS_PART_1: Destination[] = [
  {
    id: 1,
    yearLabel: '1215',
    locationTitle: 'England, 1215',
    subtitle: 'The Seeds of Liberty',
    backgroundPath: 'assets/backgrounds/bg_1215_runnymede.png',
    atmosphere: 'medieval',
    arrivalNarrative:
      'Armored barons face King John at Runnymede! Tap the markers to join the talks.',
    chronoBlunder: {
      blunderText:
        'BEEP! My glitchy memory says King John wrote Magna Carta himself because he LOVED sharing power!',
      correctionPrompt: 'Fix CHRONO-9’s glitch:',
      options: [
        {
          label: 'No! Angry barons forced King John to seal it to limit his power.',
          isCorrect: true,
          chronoReply:
            'ZAP! Fixed! Barons forced King John to accept written limits on his power!',
        },
        {
          label: 'George Washington mailed it to King John.',
          isCorrect: false,
          chronoReply:
            'WAIT! Washington wasn’t born for 500 more years! Try again!',
        },
        {
          label: 'King John invented the U.S. Constitution in 1215.',
          isCorrect: false,
          chronoReply:
            'BZZZT! That came 572 years later! Who pressured King John?',
        },
      ],
    },
    hotspots: [
      {
        id: 'd1_runnymede_council',
        title: 'The Runnymede Pavilion',
        shortLabel: 'Talk to King John & Barons',
        icon: '👑',
        xPercent: 72,
        yPercent: 56,
        speakerName: 'King John, Langton & Barons',
        speakerRole: 'Runnymede Talks (1215)',
        unlocksDocs: ['magna_carta'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'Archbishop Stephen Langton',
              role: 'Mediator (1215)',
              avatarEmoji: '⛪',
              avatarColor: '#9f4a3c',
              text: 'Time traveler! King John taxed nobles unfairly and seized land with no trial. Ask me why the barons marched here!',
              options: [
                {
                  label: 'Why are the barons wearing armor today?',
                  response: 'They want King John to know they are serious about written rules!',
                  speaker: 'Archbishop Stephen Langton',
                  feedback: 'The barons demanded real limits on the King.',
                  advances: true,
                },
                {
                  label: 'Are they trying to fire the King?',
                  response: 'No—they still want a king, just one who obeys the law!',
                  speaker: 'Archbishop Stephen Langton',
                  feedback: 'Magna Carta limited royal power without ending the monarchy.',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'Baron Robert Fitzwalter',
              role: 'Leader of the Barons',
              avatarEmoji: '🛡️',
              avatarColor: '#3d5a80',
              text: 'Read Clause 39! What big rule are we forcing King John to sign?',
              authenticQuote: {
                text: '"No free man shall be seized or imprisoned... except by the lawful judgment of his equals or by the law of the land."',
                citation: 'Magna Carta, Clause 39 (1215)',
              },
              options: [
                {
                  label: 'Even the King must obey the law!',
                  response: 'Yes! Nobody—not even the crown—stands above the law!',
                  speaker: 'Baron Robert Fitzwalter',
                  isCorrect: true,
                  feedback: 'Magna Carta planted the seed of rule of law!',
                  advances: true,
                },
                {
                  label: 'Everyone in England gets to vote today!',
                  response: 'Not yet! In 1215 it mostly protected nobles—limiting the king came first.',
                  speaker: 'Baron Robert Fitzwalter',
                  isCorrect: false,
                  feedback: 'Magna Carta limited royal power rather than creating instant democracy.',
                  advances: false,
                },
              ],
            },
            {
              speaker: 'King John',
              role: 'King of England',
              avatarEmoji: '👑',
              avatarColor: '#b7791f',
              text: 'Hmph! The barons cornered me. What do you have to say to a king, traveler?',
              options: [
                {
                  label: 'Seal the charter, Your Majesty—fair laws protect everyone!',
                  response: 'Fine! Take my wax seal—just remember I was forced, not giving a gift!',
                  speaker: 'King John',
                  feedback: 'Magna Carta was sealed at Runnymede on June 15, 1215!',
                  advances: true,
                },
                {
                  label: 'Did you really think you could ignore the courts forever?',
                  response: 'Grr... apparently not! Here is my royal seal. Take your charter!',
                  speaker: 'King John',
                  feedback: 'Rule of law won the day at Runnymede!',
                  advances: true,
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd1_document_id',
        title: 'Medieval Legal Archives',
        shortLabel: 'Match Legal Sources',
        icon: '📜',
        xPercent: 28,
        yPercent: 52,
        speakerName: 'CHRONO-9 Scanner',
        speakerRole: 'Document Match Game',
        unlocksDocs: ['common_law'],
        challenge: {
          type: 'match',
          intro: 'Match Magna Carta and English Common Law to their big ideas!',
          instruction: 'Tap left, then tap its match on the right.',
          pairs: [
            {
              id: 'mc_origin',
              leftLabel: 'Magna Carta (1215)',
              leftSub: 'Runnymede Charter',
              rightId: 'r_mc_origin',
              rightLabel: 'Written agreement limiting King John’s power',
              explanation: 'Barons forced King John to accept written limits.',
            },
            {
              id: 'cl_origin',
              leftLabel: 'English Common Law',
              leftSub: 'No Single Author',
              rightId: 'r_cl_origin',
              rightLabel: 'Laws built from judges’ court rulings over centuries',
              explanation: 'Common Law grew from real court decisions.',
            },
            {
              id: 'mc_limit',
              leftLabel: 'Rule of Law',
              leftSub: 'Clause 39',
              rightId: 'r_mc_limit',
              rightLabel: 'Even a ruler must follow fair legal rules',
              explanation: 'Nobody stands above the law!',
            },
            {
              id: 'cl_precedent',
              leftLabel: 'Precedent',
              leftSub: 'Court Tradition',
              rightId: 'r_cl_precedent',
              rightLabel: 'Using past court rulings to keep new trials fair',
              explanation: 'Precedent kept judges consistent and fair.',
            },
          ],
          successFeedback: 'Both Magna Carta and Common Law are locked into your Archive!',
        },
      },
      {
        id: 'd1_rule_of_law',
        title: 'Court of the Realm',
        shortLabel: 'Rule of Law Trial',
        icon: '⚖️',
        xPercent: 50,
        yPercent: 38,
        speakerName: 'Royal Magistrate',
        speakerRole: 'Quick Court Challenge',
        challenge: {
          type: 'quiz',
          intro: 'You are the judge! Rule on 3 quick 1215 cases.',
          questions: [
            {
              prompt: 'Case 1: The sheriff grabs a baker’s grain with no trial. What does Magna Carta say?',
              options: [
                {
                  label: 'Unfair! Even the King’s officers must obey the law.',
                  isCorrect: true,
                  feedback: 'Right! Magna Carta stopped unfair royal seizures.',
                },
                {
                  label: 'Allowed! The King can ignore courts.',
                  isCorrect: false,
                  feedback: 'Magna Carta stopped unfair royal seizures!',
                },
              ],
            },
            {
              prompt: 'Case 2: Three older cases already settled this land dispute. What does Common Law say?',
              options: [
                {
                  label: 'Flip a coin for a random winner.',
                  isCorrect: false,
                  feedback: 'Common Law keeps courts consistent—not random!',
                },
                {
                  label: 'Follow past rulings (precedent) to stay fair.',
                  isCorrect: true,
                  feedback: 'Spot on! Precedent is the heart of Common Law.',
                },
              ],
            },
            {
              prompt: 'Case 3: "Magna Carta created American democracy in 1215." True or false?',
              options: [
                {
                  label: 'False—it planted the seed of limited government for later.',
                  isCorrect: true,
                  feedback: 'Great catch! It inspired America centuries later.',
                },
                {
                  label: 'True—King John built Congress in 1215.',
                  isCorrect: false,
                  feedback: 'Way too early! Congress came 570+ years later.',
                },
              ],
            },
          ],
        },
      },
    ],
    artifactName: 'The Runnymede Seal',
    artifactDescription: 'Honors the rule of law.',
    passwordClueWord: 'WE',
    passwordClueReflection:
      'In 1215, people realized "WE" all stand under the same law.',
  },
  {
    id: 2,
    yearLabel: '1606–1612',
    locationTitle: 'Jamestown & London, 1606–1612',
    subtitle: 'A New World and New Ideas',
    backgroundPath: 'assets/backgrounds/bg_1607_jamestown.png',
    atmosphere: 'harbor',
    arrivalNarrative:
      'Ships bob beside Jamestown fort! Tap the markers to explore the Virginia Company Charters.',
    chronoBlunder: {
      blunderText:
        'BEEP! My radar says the Virginia Company Charters were pirate treasure maps that took away colonists’ rights!',
      correctionPrompt: 'Fix CHRONO-9’s glitch:',
      options: [
        {
          label: 'No! King James I granted them to start Jamestown and protect colonists’ English rights!',
          isCorrect: true,
          chronoReply:
            'DING! Fixed! The Virginia Company Charters launched Jamestown and promised English rights!',
        },
        {
          label: 'Yes, Blackbeard signed them on a pirate ship.',
          isCorrect: false,
          chronoReply:
            'ARRR—nope! King James I issued these royal charters. Try again!',
        },
      ],
    },
    hotspots: [
      {
        id: 'd2_london_jamestown',
        title: 'Jamestown Pier',
        shortLabel: 'Talk to King James & Settler',
        icon: '⛵',
        xPercent: 66,
        yPercent: 58,
        speakerName: 'King James I & Colonist',
        speakerRole: 'Royal Charter Talks',
        unlocksDocs: ['va_charters'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'King James I',
              role: 'King of England',
              avatarEmoji: '👑',
              avatarColor: '#8b5e34',
              text: 'I grant the Charters of the Virginia Company of London! Sail west and build Jamestown. Have a question before you sail?',
              options: [
                {
                  label: 'Your Majesty, who will make local rules in Jamestown?',
                  response: 'The Virginia Company leaders and councils will govern the settlement for me!',
                  speaker: 'King James I',
                  feedback: 'The charters set up colonial government.',
                  advances: true,
                },
                {
                  label: 'Will settlers still keep their English rights?',
                  response: 'Yes! I wrote that promise right into the royal charters!',
                  speaker: 'King James I',
                  feedback: 'Colonists carried English liberties across the sea.',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'Jamestown Colonist',
              role: 'Early Virginia Settler',
              avatarEmoji: '🏡',
              avatarColor: '#2f6f4e',
              text: 'Crossing the Atlantic is scary! Read this line from our charter—what does it guarantee us?',
              authenticQuote: {
                text: '"All and every the Persons... within the said Colonies... shall have and enjoy all Liberties, Franchises, and Immunities... as if they had been abiding and born within England."',
                citation: 'Charters of the Virginia Company of London',
              },
              options: [
                {
                  label: 'You keep the same rights as citizens born in England!',
                  response: 'Yes! We brought our English liberties right here to Virginia!',
                  speaker: 'Jamestown Colonist',
                  isCorrect: true,
                  feedback: 'The Virginia Company Charters extended English rights to colonists!',
                  advances: true,
                },
                {
                  label: 'Virginia is breaking away from England right now!',
                  response: 'Whoa, not yet! Independence is still 170 years away!',
                  speaker: 'Jamestown Colonist',
                  isCorrect: false,
                  feedback: 'In 1607, Virginia was a loyal English colony.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd2_charter_powers',
        title: 'Charter Power Sort',
        shortLabel: 'Sort Charter Powers',
        icon: '📦',
        xPercent: 28,
        yPercent: 48,
        speakerName: 'Virginia Company Clerk',
        speakerRole: '3-Bucket Sorting Game',
        challenge: {
          type: 'sort_buckets',
          intro: 'The Virginia Company Charters did THREE big jobs!',
          instruction: 'Sort each card into the right bucket:',
          buckets: [
            { id: 'settle', label: 'Start Jamestown', sub: 'Build the Colony' },
            { id: 'govern', label: 'Set Up Government', sub: 'Leaders & Laws' },
            { id: 'rights', label: 'Protect Rights', sub: 'English Liberties' },
          ],
          items: [
            {
              id: 'vc1',
              label: 'Allowed the Virginia Company to sail west and found Jamestown',
              correctBucket: 'settle',
              explanation: 'Launched the first permanent English colony!',
            },
            {
              id: 'vc2',
              label: 'Promised colonists the same liberties as people born in England',
              correctBucket: 'rights',
              explanation: 'English rights became a cornerstone of American liberty!',
            },
            {
              id: 'vc3',
              label: 'Let company councils make local laws and run the colony',
              correctBucket: 'govern',
              explanation: 'Organized colonial government and self-rule!',
            },
            {
              id: 'vc4',
              label: 'Protected settlers’ English legal rights across the ocean',
              correctBucket: 'rights',
              explanation: 'Colonists packed their rights along with supplies!',
            },
          ],
          successFeedback: 'Awesome! You mastered the Virginia Company Charters!',
        },
      },
      {
        id: 'd2_rights_match',
        title: 'Harbor Trading Post',
        shortLabel: 'Match Charter Clues',
        icon: '🔍',
        xPercent: 48,
        yPercent: 64,
        speakerName: 'Colonial Captain',
        speakerRole: 'Quick Match Game',
        challenge: {
          type: 'match',
          intro: 'Connect each Jamestown term to what it did!',
          instruction: 'Tap left, then tap its match on the right.',
          pairs: [
            {
              id: 'jm_charters',
              leftLabel: 'Virginia Company Charters',
              leftSub: '1606–1612',
              rightId: 'r_jm_charters',
              rightLabel: 'Founded Jamestown, set up government, and guaranteed English rights',
              explanation: 'The written foundation of the Virginia colony.',
            },
            {
              id: 'jm_king',
              leftLabel: 'King James I',
              leftSub: 'English Monarch',
              rightId: 'r_jm_king',
              rightLabel: 'Granted the royal charters to the Virginia Company',
              explanation: 'Settlers needed the King’s royal charter.',
            },
            {
              id: 'jm_rights',
              leftLabel: 'Rights of Englishmen',
              leftSub: 'Lasting Legacy',
              rightId: 'r_jm_rights',
              rightLabel: 'Guaranteed colonists kept their legal liberties in America',
              explanation: 'Later Americans defended these exact rights!',
            },
          ],
          successFeedback: 'Great job! English rights took root in Jamestown!',
        },
      },
    ],
    artifactName: 'The Jamestown Compass',
    artifactDescription: 'Honors English rights carried across the sea.',
    passwordClueWord: 'THE',
    passwordClueReflection:
      'THE Virginia Company Charters brought English rights to America.',
  },
  {
    id: 3,
    yearLabel: '1776',
    locationTitle: 'Virginia & Philadelphia, 1776',
    subtitle: 'The Declaration of Independence',
    backgroundPath: 'assets/backgrounds/bg_1776_philadelphia.png',
    atmosphere: 'candlelight',
    arrivalNarrative:
      'Candlelight flickers over fresh ink! Tap the markers to meet Mason and Jefferson in 1776.',
    chronoBlunder: {
      blunderText:
        'ALERT! My wires say Thomas Jefferson wrote the Constitution in 1776, and George Mason copied him AFTER July 4!',
      correctionPrompt: 'Fix CHRONO-9’s double glitch:',
      options: [
        {
          label: 'Backwards! George Mason wrote Virginia’s Declaration FIRST (June 1776), then Jefferson drafted Independence (July 1776)!',
          isCorrect: true,
          chronoReply:
            'WHOA! Fixed! Mason came FIRST in June 1776—and the Constitution came 11 years later!',
        },
        {
          label: 'Ben Franklin wrote both alone in 1775.',
          isCorrect: false,
          chronoReply:
            'Franklin helped on the Committee of Five, but Mason and Jefferson were the main writers!',
        },
      ],
    },
    hotspots: [
      {
        id: 'd3_mason_jefferson',
        title: 'The Writing Desk',
        shortLabel: 'Talk to Mason & Jefferson',
        icon: '🖋️',
        xPercent: 50,
        yPercent: 56,
        speakerName: 'George Mason & Thomas Jefferson',
        speakerRole: '1776 Natural Rights Talks',
        unlocksDocs: ['va_declaration_rights', 'declaration_independence'],
        challenge: {
          type: 'dialogue',
          steps: [
            {
              speaker: 'George Mason',
              role: 'Virginia Declaration of Rights (June 1776)',
              avatarEmoji: '📜',
              avatarColor: '#7b341e',
              text: 'Hello, traveler! Virginia just passed my Declaration of Rights in June 1776. Ask me why I wrote it!',
              authenticQuote: {
                text: '"All men are by nature equally free and independent, and have certain inherent rights... life and liberty..."',
                citation: 'Virginia Declaration of Rights (June 12, 1776)',
              },
              options: [
                {
                  label: 'Mr. Mason, what are "inherent rights"?',
                  response: 'Rights you are born with—like life and liberty! No king can take them away!',
                  speaker: 'George Mason',
                  feedback: 'Mason’s June 1776 words inspired both Jefferson and the Bill of Rights!',
                  advances: true,
                },
                {
                  label: 'Did you write this BEFORE July 4, 1776?',
                  response: 'Yes! Three weeks earlier—and my friend Thomas Jefferson is reading it right now!',
                  speaker: 'George Mason',
                  feedback: 'Virginia Declaration of Rights came FIRST!',
                  advances: true,
                },
              ],
            },
            {
              speaker: 'Thomas Jefferson',
              role: 'Declaration of Independence (July 1776)',
              avatarEmoji: '🪶',
              avatarColor: '#2b6cb0',
              text: 'Mr. Mason’s words inspired my draft! Help me check our core message to King George III:',
              authenticQuote: {
                text: '"All men are created equal... endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness."',
                citation: 'Declaration of Independence (July 4, 1776)',
              },
              options: [
                {
                  label: 'Government gets power from the people’s consent and must protect rights!',
                  response: 'Spot on! If a government breaks that trust, the people can change it!',
                  speaker: 'Thomas Jefferson',
                  isCorrect: true,
                  feedback: 'Natural rights + consent of the governed = the heart of 1776!',
                  advances: true,
                },
                {
                  label: 'Kings hold all power, and citizens can never speak up.',
                  response: 'No way! That’s the exact royal idea we are rejecting!',
                  speaker: 'Thomas Jefferson',
                  isCorrect: false,
                  feedback: 'Government exists to protect natural rights with the people’s consent.',
                  advances: false,
                },
              ],
            },
          ],
        },
      },
      {
        id: 'd3_grievances',
        title: 'Colonial Broadsides',
        shortLabel: 'Spot Real Grievances',
        icon: '📣',
        xPercent: 25,
        yPercent: 44,
        speakerName: 'Richard Henry Lee',
        speakerRole: 'Real vs. Fake Game',
        challenge: {
          type: 'grievance_inspect',
          intro: 'Spot the REAL 1776 complaints against King George III—watch out for CHRONO-9’s prank!',
          instruction: 'Tap Real 1776 or Not 1776:',
          statements: [
            {
              id: 'g1',
              text: 'Taxing colonies without their consent.',
              isTrueGrievance: true,
              explanation: 'Real! "No taxation without representation!"',
            },
            {
              id: 'g2',
              text: 'Forcing colonists to house British soldiers in peacetime.',
              isTrueGrievance: true,
              explanation: 'Real! Colonists hated forced quartering of troops.',
            },
            {
              id: 'g3',
              text: 'Taking away the right to a fair jury trial.',
              isTrueGrievance: true,
              explanation: 'Real! Denying jury trials broke English rights.',
            },
            {
              id: 'g4',
              text: 'Shutting off colonial Wi-Fi and charging smartphone fees.',
              isTrueGrievance: false,
              explanation: 'Fake! CHRONO-9 snuck that joke into 1776!',
            },
            {
              id: 'g5',
              text: 'Shutting down elected colonial assemblies.',
              isTrueGrievance: true,
              explanation: 'Real! The King dissolved assemblies that spoke up.',
            },
          ],
          successFeedback: 'Sharp eyes! Those complaints later inspired the Bill of Rights!',
        },
      },
      {
        id: 'd3_author_match',
        title: 'Founders’ Ledger',
        shortLabel: 'Match Founders & Docs',
        icon: '📚',
        xPercent: 76,
        yPercent: 48,
        speakerName: 'Congress Clerk',
        speakerRole: 'Quick Match Game',
        challenge: {
          type: 'match',
          intro: 'Match each 1776 hero to their role!',
          instruction: 'Tap a person on the left, then their match on the right.',
          pairs: [
            {
              id: 'm_mason',
              leftLabel: 'George Mason',
              leftSub: 'June 1776',
              rightId: 'rm_mason',
              rightLabel: 'Wrote the Virginia Declaration of Rights first',
              explanation: 'Came three weeks before July 4!',
            },
            {
              id: 'm_jefferson',
              leftLabel: 'Thomas Jefferson',
              leftSub: 'July 4, 1776',
              rightId: 'rm_jefferson',
              rightLabel: 'Main drafter of the Declaration of Independence',
              explanation: 'Wrote Life, Liberty, and the pursuit of Happiness.',
            },
            {
              id: 'm_committee',
              leftLabel: 'Committee of Five',
              leftSub: 'Jefferson, Adams, Franklin...',
              rightId: 'rm_committee',
              rightLabel: 'Five-leader team picked to prepare the Declaration',
              explanation: 'Worked together to present the Declaration.',
            },
            {
              id: 'm_lee',
              leftLabel: 'Richard Henry Lee',
              leftSub: 'Virginia Delegate',
              rightId: 'rm_lee',
              rightLabel: 'Proposed the resolution for independence',
              explanation: 'Kicked off the vote for independence!',
            },
          ],
          successFeedback: '100% accurate! You mastered the heroes of 1776!',
        },
      },
    ],
    artifactName: 'The Liberty Quill',
    artifactDescription: 'Honors natural rights and consent of the governed.',
    passwordClueWord: 'PEOPLE',
    passwordClueReflection:
      'Government gets its power from the PEOPLE.',
  },
];
