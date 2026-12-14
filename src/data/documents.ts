import type { DocId, HistoricalDocument } from '../types';

export const HISTORICAL_DOCUMENTS: HistoricalDocument[] = [
  {
    id: 'magna_carta',
    title: 'Magna Carta',
    date: 'June 15, 1215',
    destinationId: 1,
    authorshipLabel: 'Negotiated by King John & English Barons',
    authorshipDetail:
      'English barons forced King John to seal this Great Charter at Runnymede. No single person wrote it.',
    background:
      'King John taxed nobles heavily and took property without fair trials. Armed barons met him in a meadow and demanded written limits on his power.',
    excerpt:
      '"No free man shall be seized or imprisoned... except by the lawful judgment of his equals or by the law of the land."',
    excerptSource: 'Magna Carta, Clause 39 (1215)',
    significance:
      'It proved that even a king must obey the law. That big idea is called the rule of law.',
    constitutionalConnection:
      'Inspired limited government and fair legal trials (due process) in the U.S. Constitution.',
  },
  {
    id: 'common_law',
    title: 'English Common Law',
    date: 'From the 1100s Onward',
    destinationId: 1,
    authorshipLabel: 'Built by English Judges Over Centuries',
    authorshipDetail:
      'No single author wrote Common Law. It grew over time from real court rulings.',
    background:
      'Traveling judges in England wrote down their decisions. Later judges used those past rulings—called precedent—to decide similar cases fairly.',
    excerpt:
      '"The law is built not upon the whim of a single ruler, but upon custom, reason, and the recorded judgments of courts."',
    excerptSource: 'Common Law Principle of Precedent',
    significance:
      'Using past rulings made courts fair and predictable instead of letting rulers make up rules on the spot.',
    constitutionalConnection:
      'Shaped American courts, jury trials, and how U.S. judges use precedent today.',
  },
  {
    id: 'va_charters',
    title: 'Charters of the Virginia Company of London',
    date: '1606–1612',
    destinationId: 2,
    authorshipLabel: 'Issued by King James I of England',
    authorshipDetail:
      'Royal charters granted by King James I to the Virginia Company of London to build a colony in North America.',
    background:
      'English settlers sailed across the Atlantic and founded Jamestown in 1607. The charters gave the Virginia Company permission to build the colony and set up local rules.',
    excerpt:
      '"All and every the Persons... within the said Colonies... shall have and enjoy all Liberties, Franchises, and Immunities... as if they had been abiding and born within England."',
    excerptSource: 'Charters of the Virginia Company of London',
    significance:
      'The charters established Jamestown, organized colonial government, and promised colonists the same rights as people living in England.',
    constitutionalConnection:
      'Planted the idea of guaranteed English rights and self-government in America.',
  },
  {
    id: 'va_declaration_rights',
    title: 'Virginia Declaration of Rights',
    date: 'June 12, 1776',
    destinationId: 3,
    authorshipLabel: 'Author: George Mason',
    authorshipDetail:
      'Written by George Mason in Virginia—three weeks BEFORE the Declaration of Independence.',
    background:
      'As Virginia broke away from Britain, leaders wanted a clear list of rights to protect citizens from unfair government.',
    excerpt:
      '"All men are by nature equally free and independent, and have certain inherent rights... life and liberty, property, and pursuing happiness and safety."',
    excerptSource: 'Virginia Declaration of Rights, Section 1 (1776)',
    significance:
      'It declared that government power comes from the people and protected rights like jury trials and a free press.',
    constitutionalConnection:
      'Served as a model for both the Declaration of Independence and the U.S. Bill of Rights.',
  },
  {
    id: 'declaration_independence',
    title: 'Declaration of Independence',
    date: 'July 4, 1776',
    destinationId: 3,
    authorshipLabel: 'Principal Drafter: Thomas Jefferson (Committee of Five)',
    authorshipDetail:
      'Drafted mainly by Thomas Jefferson with John Adams, Benjamin Franklin, Roger Sherman, and Robert Livingston.',
    background:
      'After years of unfair taxes and ignored petitions, the 13 colonies announced their break from King George III.',
    excerpt:
      '"All men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness."',
    excerptSource: 'Declaration of Independence (July 4, 1776)',
    significance:
      'It stated that people have natural rights and that governments get their power from the consent of the governed.',
    constitutionalConnection:
      'Set the big American ideals of equality and liberty that the Constitution was built to protect.',
  },
  {
    id: 'articles_confederation',
    title: 'Articles of Confederation',
    date: 'Adopted 1777; Ratified 1781',
    destinationId: 4,
    authorshipLabel: 'Principal Drafter: John Dickinson',
    authorshipDetail:
      'America’s very first national constitution, written by the Continental Congress.',
    background:
      'Fearing another bossy king, the 13 states kept most power for themselves. The Articles helped win the Revolutionary War, but left Congress too weak.',
    excerpt:
      '"Each state retains its sovereignty, freedom, and independence..."',
    excerptSource: 'Articles of Confederation, Article II',
    significance:
      'Congress could not collect taxes, regulate trade, or enforce laws—and there was no President or national court.',
    constitutionalConnection:
      'Its weaknesses showed Americans why they needed to write the U.S. Constitution in 1787.',
  },
  {
    id: 'va_statute_religion',
    title: 'Virginia Statute for Religious Freedom',
    date: 'January 16, 1786',
    destinationId: 4,
    authorshipLabel: 'Author: Thomas Jefferson (Passed with James Madison)',
    authorshipDetail:
      'Written by Thomas Jefferson and guided into Virginia law by James Madison.',
    background:
      'In colonial Virginia, people had to pay taxes to support one official church. Jefferson believed faith should always be a free choice.',
    excerpt:
      '"No man shall be compelled to frequent or support any religious worship... all men shall be free to profess their opinion in matters of religion."',
    excerptSource: 'Virginia Statute for Religious Freedom (1786)',
    significance:
      'It ended state-funded churches in Virginia and protected every person’s freedom of conscience.',
    constitutionalConnection:
      'Directly inspired freedom of religion in the First Amendment of the Bill of Rights.',
  },
  {
    id: 'virginia_plan',
    title: 'The Virginia Plan',
    date: 'May 29, 1787',
    destinationId: 5,
    authorshipLabel: 'Designed by James Madison; Presented by Edmund Randolph',
    authorshipDetail:
      'Proposed at the start of the Constitutional Convention in Philadelphia.',
    background:
      'Large states like Virginia wanted a strong new national government with representation based on each state’s population.',
    excerpt:
      '"A national Government ought to be established consisting of a supreme Legislative, Executive & Judiciary."',
    excerptSource: 'Virginia Plan, Resolution 3 (1787)',
    significance:
      'Introduced the idea of three branches of government and a Congress where bigger states got more votes.',
    constitutionalConnection:
      'Gave the Constitution its three-branch design and shaped the House of Representatives.',
  },
  {
    id: 'new_jersey_plan',
    title: 'The New Jersey Plan',
    date: 'June 15, 1787',
    destinationId: 5,
    authorshipLabel: 'Presented by William Paterson',
    authorshipDetail:
      'Created by smaller states worried that big states would outvote them.',
    background:
      'States like New Jersey and Delaware wanted to keep equal voting power for every state—big or small.',
    excerpt:
      '"The Articles of Confederation ought to be so revised, corrected & enlarged..."',
    excerptSource: 'New Jersey Plan, Resolution 1 (1787)',
    significance:
      'Called for a one-house Congress where every state had one equal vote.',
    constitutionalConnection:
      'Led to the Great Compromise and gave every state two equal votes in the U.S. Senate.',
  },
  {
    id: 'us_constitution',
    title: 'United States Constitution',
    date: 'Signed Sept. 17, 1787',
    destinationId: 5,
    authorshipLabel: 'Constitutional Convention Delegates (Madison, Morris & Others)',
    authorshipDetail:
      'Hammered out through a summer of tough debates and compromises in Philadelphia.',
    background:
      'Fifty-five delegates met in Independence Hall to replace the weak Articles. Gouverneur Morris helped polish the famous Preamble.',
    excerpt:
      '"We the People of the United States, in Order to form a more perfect Union... do ordain and establish this Constitution."',
    excerptSource: 'Preamble to the U.S. Constitution (1787)',
    significance:
      'Created three balanced branches of government, shared power between states and the nation, and put "We the People" in charge.',
    constitutionalConnection:
      'Still serves as the supreme law of the United States today.',
  },
  {
    id: 'federalist_papers',
    title: 'The Federalist Papers',
    date: '1787–1788',
    destinationId: 5,
    authorshipLabel: 'Alexander Hamilton, James Madison & John Jay',
    authorshipDetail:
      '85 newspaper essays written under the pen name "Publius" to support ratifying the Constitution.',
    background:
      'Anti-Federalists worried the new government was too strong. The Federalist Papers explained how checks and balances would keep power fair.',
    excerpt:
      '"Ambition must be made to counteract ambition... If men were angels, no government would be necessary."',
    excerptSource: 'Federalist No. 51, James Madison (1788)',
    significance:
      'Helped convince states to approve the Constitution and explained how the branches check each other.',
    constitutionalConnection:
      'Remains the best guide to why the Framers designed our Constitution the way they did.',
  },
  {
    id: 'bill_of_rights',
    title: 'The Bill of Rights',
    date: 'Proposed 1789; Ratified Dec. 15, 1791',
    destinationId: 6,
    authorshipLabel: 'Proposed by James Madison; Ratified by the States',
    authorshipDetail:
      'The first ten amendments added to the U.S. Constitution to protect individual freedoms.',
    background:
      'Many states agreed to ratify the Constitution only after leaders promised to add a written list of citizens’ rights.',
    excerpt:
      '"Congress shall make no law... abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble..."',
    excerptSource: 'First Amendment (1791)',
    significance:
      'Protects everyday freedoms like speech, religion, privacy, and fair jury trials, while limiting government power.',
    constitutionalConnection:
      'Keeps the promise of liberty alive for every American—including kids and students—every day.',
  },
];

export function getDocumentById(id: DocId): HistoricalDocument | undefined {
  return HISTORICAL_DOCUMENTS.find((d) => d.id === id);
}
