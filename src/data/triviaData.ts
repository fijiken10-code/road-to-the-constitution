import type { EraTriviaSet } from '../types';

export const ERA_TRIVIA_SETS: EraTriviaSet[] = [
  {
    afterDestId: 1,
    title: 'Era 1 Speed Trivia!',
    subtitle: 'Beat the 20s clock before warping to Jamestown!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'Who forced King John to seal Magna Carta in 1215?',
        choices: ['Angry English barons', 'George Washington', 'Jamestown colonists', 'Pirate captains'],
        correctIndex: 0,
        fact: 'Barons marched to Runnymede to limit the King!',
      },
      {
        prompt: 'What big idea did Magna Carta plant?',
        choices: ['Even a king must obey the law', 'Everyone gets a free horse', 'No more taxes ever', 'Kings rule forever'],
        correctIndex: 0,
        fact: 'Rule of law means nobody stands above the law!',
      },
      {
        prompt: 'How did English Common Law grow?',
        choices: ['From judges’ court rulings over centuries', 'One king wrote it overnight', 'From a 1776 newspaper', 'By flipping coins'],
        correctIndex: 0,
        fact: 'Past court rulings (precedent) kept trials fair!',
      },
      {
        prompt: 'What was your Era 1 password clue word?',
        choices: ['WE', 'KING', 'GOLD', 'CROWN'],
        correctIndex: 0,
        fact: 'WE — the first word of the final password!',
      },
    ],
  },
  {
    afterDestId: 2,
    title: 'Era 2 Speed Trivia!',
    subtitle: 'Charge the Time Drive for 1776!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'Who granted the Charters of the Virginia Company?',
        choices: ['King James I', 'King John', 'Thomas Jefferson', 'Ben Franklin'],
        correctIndex: 0,
        fact: 'King James I issued the royal charters for Virginia!',
      },
      {
        prompt: 'Which settlement did the Virginia Company Charters start?',
        choices: ['Jamestown', 'Philadelphia', 'Boston', 'Runnymede'],
        correctIndex: 0,
        fact: 'Jamestown became the first permanent English colony!',
      },
      {
        prompt: 'What huge promise did the charters give settlers?',
        choices: ['The same rights as English citizens', 'Free castles', 'Instant independence', 'No local laws'],
        correctIndex: 0,
        fact: 'Colonists carried English liberties across the sea!',
      },
      {
        prompt: 'What was your Era 2 password clue word?',
        choices: ['THE', 'SHIP', 'FORT', 'SEA'],
        correctIndex: 0,
        fact: 'WE + THE — two clue words down!',
      },
    ],
  },
  {
    afterDestId: 3,
    title: 'Era 3 Speed Trivia!',
    subtitle: '20-second blast before 1781!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'Who wrote the Virginia Declaration of Rights FIRST in June 1776?',
        choices: ['George Mason', 'King George III', 'Daniel Shays', 'King James I'],
        correctIndex: 0,
        fact: 'Mason’s June 1776 document inspired Jefferson!',
      },
      {
        prompt: 'Who was the main writer of the Declaration of Independence?',
        choices: ['Thomas Jefferson', 'King John', 'Patrick Henry', 'James Madison'],
        correctIndex: 0,
        fact: 'Jefferson drafted it with the Committee of Five!',
      },
      {
        prompt: 'Where does a fair government get its power?',
        choices: ['From the people’s consent', 'From royal crowns', 'From secret wizards', 'From big armies'],
        correctIndex: 0,
        fact: 'Consent of the governed puts people in charge!',
      },
      {
        prompt: 'Which was a REAL 1776 complaint against King George III?',
        choices: ['Taxing colonists without consent', 'Turning off colonial Wi-Fi', 'Banning skateboards', 'Closing pizza shops'],
        correctIndex: 0,
        fact: '"No taxation without representation" sparked revolution!',
      },
    ],
  },
  {
    afterDestId: 4,
    title: 'Era 4 Speed Trivia!',
    subtitle: 'Power up for the 1787 Convention!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'Why was Congress so weak under the Articles of Confederation?',
        choices: ['No power to tax and no President', 'Too many presidents', 'Too much gold', 'A giant navy'],
        correctIndex: 0,
        fact: 'States kept almost all power, leaving Congress broke!',
      },
      {
        prompt: 'What 1786 protest was a wake-up call for a stronger government?',
        choices: ['Shays’ Rebellion', 'The Boston Tea Party', 'Runnymede Fair', 'Jamestown Feast'],
        correctIndex: 0,
        fact: 'Shays’ Rebellion showed Congress couldn’t handle crises!',
      },
      {
        prompt: 'What did Jefferson’s 1786 Virginia Statute protect?',
        choices: ['Freedom of religion', 'Free horses', 'Royal taxes', 'One official church'],
        correctIndex: 0,
        fact: 'Government cannot force anyone’s faith!',
      },
      {
        prompt: 'How many states had to agree to change the Articles?',
        choices: ['All 13 states', 'Just 2 states', 'Only Virginia', '5 states'],
        correctIndex: 0,
        fact: 'Needing all 13 states made changes almost impossible!',
      },
    ],
  },
  {
    afterDestId: 5,
    title: 'Era 5 Speed Trivia!',
    subtitle: 'Lightning round before 1789!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'How did the Great Compromise build Congress?',
        choices: ['House (by population) + Senate (2 per state)', 'Only 1 giant Senate', 'Only big states vote', 'A royal council'],
        correctIndex: 0,
        fact: 'Both big and small states got a fair voice!',
      },
      {
        prompt: 'Which branch of government MAKES the laws?',
        choices: ['Legislative (Congress)', 'Executive (President)', 'Judicial (Courts)', 'Royal Guard'],
        correctIndex: 0,
        fact: 'Congress writes laws; President enforces; Courts interpret!',
      },
      {
        prompt: 'What are the famous first three words of the Constitution?',
        choices: ['We the People', 'We the Kings', 'Once Upon Time', 'All the States'],
        correctIndex: 0,
        fact: '"We the People" means citizens hold the power!',
      },
      {
        prompt: 'What did Federalists promise so states would ratify the Constitution?',
        choices: ['To add a Bill of Rights', 'To crown a king', 'To cancel taxes', 'To erase Congress'],
        correctIndex: 0,
        fact: 'That promise led straight to the Bill of Rights!',
      },
    ],
  },
  {
    afterDestId: 6,
    title: 'Final Victory Blitz!',
    subtitle: 'One last 20s sprint before the Final Password!',
    durationSeconds: 20,
    questions: [
      {
        prompt: 'How many amendments make up the Bill of Rights?',
        choices: ['The first 10 amendments', '3 amendments', '50 amendments', '1 amendment'],
        correctIndex: 0,
        fact: 'Proposed in 1789, ratified in 1791 — 10 core rights!',
      },
      {
        prompt: 'Which amendment protects speech, religion, press, assembly, and petition?',
        choices: ['1st Amendment', '3rd Amendment', '7th Amendment', '10th Amendment'],
        correctIndex: 0,
        fact: 'The 1st Amendment guards five big everyday freedoms!',
      },
      {
        prompt: 'Which amendment protects homes from unreasonable searches?',
        choices: ['4th Amendment', '2nd Amendment', '8th Amendment', '9th Amendment'],
        correctIndex: 0,
        fact: 'Police need probable cause and a warrant!',
      },
      {
        prompt: 'Who introduced the Bill of Rights in the First Congress?',
        choices: ['James Madison', 'King John', 'King James I', 'Daniel Shays'],
        correctIndex: 0,
        fact: 'Madison kept the ratification promise in 1789!',
      },
    ],
  },
];

export function getTriviaForEra(afterDestId: number): EraTriviaSet {
  return ERA_TRIVIA_SETS.find((t) => t.afterDestId === afterDestId) || ERA_TRIVIA_SETS[0];
}
