/**
 * WHISPERS OF WAR — OFFICIAL TOURNAMENT RULES & REGULATIONS
 * The text shown on /rules. Edit the wording here.
 */

export interface RuleBlock {
  /** Sub-heading, e.g. "2.1 Team Composition" */
  heading?: string;
  /** Sentence shown before the list */
  intro?: string;
  /** Numbered clauses ("1.", "2.") or plain bullets */
  style: 'numbered' | 'bullets';
  items: string[];
}

export interface RuleSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  lead?: string;
  blocks: RuleBlock[];
  closing?: string[];
  /** Section 4 shows the points table below */
  showPointsTable?: boolean;
}

export const RULEBOOK_INTRO =
  'These rules govern participation in the Whispers of War Mobile Legends: Bang Bang tournament. All teams, players, captains and substitutes are expected to understand and follow them. Participation in the tournament constitutes acceptance of these rules.';

/** Must match calculateMatchPoints() in ./scoring.ts */
export const POINTS_TABLE: Array<{ stage: string; result: string; winner: number; loser: number }> = [
  { stage: 'Group Stage (BO1)', result: 'Win', winner: 1, loser: 0 },
  { stage: 'Group Stage (BO1)', result: 'Walkover', winner: 1, loser: 0 },
  { stage: 'BO3 series', result: '2–0 win', winner: 3, loser: 0 },
  { stage: 'BO3 series', result: '2–1 win', winner: 2, loser: 1 },
  { stage: 'BO3 series', result: 'Walkover', winner: 2, loser: 0 },
  { stage: 'Grand Final (BO5)', result: 'Win', winner: 3, loser: 0 },
  { stage: 'Grand Final (BO5)', result: 'Walkover', winner: 2, loser: 0 },
];

export const RULEBOOK: RuleSection[] = [
  {
    id: 'general',
    number: '01',
    title: 'General Regulations',
    summary: 'Sportsmanship • Fair operation • No age restriction',
    blocks: [
      {
        style: 'numbered',
        items: [
          'All participants must follow the official tournament rules and instructions issued by the tournament organizers.',
          'All players must demonstrate sportsmanship, professionalism, and respect towards opponents, officials, and other participants.',
          'Players must not interfere with the fair operation of the tournament.',
          'Attempts to manipulate match results, standings, brackets, or tournament systems are strictly prohibited.',
          'The tournament organizers reserve the right to investigate suspected violations and take appropriate action.',
          "Any official rule changes will be communicated through the tournament's designated communication channels.",
          'There is no age restriction for participating in Whispers of War.',
        ],
      },
    ],
  },
  {
    id: 'registration',
    number: '02',
    title: 'Team Registration and Eligibility',
    summary: '5 main players • Up to 2 substitutes • Roster lock when registration closes',
    blocks: [
      {
        heading: '2.1 Team Composition',
        style: 'bullets',
        items: [
          'Each team must register five main players.',
          'Each team may register up to two substitutes.',
          'Each team must nominate one captain from its five main players.',
          'All registered players must provide accurate information during registration.',
          'Every player must have a valid Mobile Legends: Bang Bang account.',
        ],
      },
      {
        heading: '2.2 Player Eligibility',
        style: 'numbered',
        items: [
          'A player may represent only one team in this tournament.',
          'Players must compete using their registered in-game accounts.',
          "Account sharing, impersonation, and playing under another participant's identity are prohibited.",
          'Only registered and approved players may participate.',
          'Teams are responsible for ensuring the accuracy of their roster information.',
          'There is no age restriction for tournament participants.',
        ],
      },
      {
        heading: '2.3 Roster Changes and Roster Lock',
        style: 'numbered',
        items: [
          'Teams may request roster changes before the roster lock deadline, subject to approval from the tournament organizers.',
          'The official roster becomes locked once team registration closes.',
          'After the roster lock, changes are not permitted without explicit approval from the tournament organizers.',
          'Registered substitutes remain eligible to replace main players, subject to the substitution rules in Section 6.',
          'Teams must not introduce unregistered players during the tournament.',
        ],
      },
    ],
  },
  {
    id: 'structure',
    number: '03',
    title: 'Tournament Structure',
    summary: 'Groups (BO1) • Knockouts (BO3) • Double Elimination (BO3) • Grand Final (BO5)',
    lead: 'The tournament consists of four competitive stages.',
    blocks: [
      {
        heading: '3.1 Group Stage',
        style: 'bullets',
        items: [
          '16 teams will be divided into four groups: A, B, C, and D.',
          'Each group contains four teams.',
          'Each team plays every other team in its group once.',
          'All Group Stage matches are Best of 1 (BO1).',
          'Each group contains six matches, making 24 Group Stage matches in total.',
          'The top two teams from each group qualify for the Knockout Stage.',
        ],
      },
      {
        heading: '3.2 Knockout Stage',
        intro:
          'Eight qualified teams compete in four Best of 3 (BO3) matches. The four winning teams advance to the Double Elimination Stage. The four losing teams are eliminated from championship contention. The official matchups are:',
        style: 'bullets',
        items: ['A1 vs B2', 'B1 vs A2', 'C1 vs D2', 'D1 vs C2'],
      },
      {
        heading: '3.3 Double Elimination Stage',
        intro: 'The four Knockout Stage winners enter the Double Elimination Stage.',
        style: 'bullets',
        items: [
          'The stage consists of three Upper Bracket matches and two Lower Bracket matches.',
          'All matches are BO3.',
          'The team with the highest overall points among the four qualified contenders receives the opponent-selection advantage.',
          'The tournament organizers will confirm the Upper Bracket matchups before they are scheduled and published.',
          'Teams losing their first Upper Bracket series move to the Lower Bracket.',
          'A team is eliminated after its second series loss.',
          'The remaining team advances to the Grand Final.',
        ],
      },
      {
        heading: '3.4 Grand Final',
        style: 'bullets',
        items: [
          'The final two teams compete in a Best of 5 (BO5) series.',
          'The first team to win three games becomes the tournament champion.',
          'The losing team finishes as runner-up.',
          'The same general match, fair-play, evidence, substitution, and technical-issue regulations apply to the Grand Final.',
        ],
      },
    ],
  },
  {
    id: 'points',
    number: '04',
    title: 'Group Stage Points and Standings',
    summary: 'Official points table • Top 2 per group qualify • Tie-breakers',
    showPointsTable: true,
    blocks: [
      {
        style: 'numbered',
        items: [
          'Group Stage points will be awarded according to the official points system established and displayed on the Whispers of War website.',
          'All participating teams must refer to the website for the applicable points distribution.',
          'Match results must be verified before standings are updated.',
          'Walkovers will be handled according to the official points system displayed on the website.',
          'Teams will be ranked according to their accumulated points.',
          'The top two teams from each group qualify for the Knockout Stage.',
          'If two or more teams are tied and the tie affects qualification or another important tournament position, a tie-breaker may be arranged.',
        ],
      },
    ],
  },
  {
    id: 'scheduling',
    number: '05',
    title: 'Match Scheduling and Attendance',
    summary: 'Be ready on time • 10-minute maximum wait • Walkover procedure',
    blocks: [
      {
        style: 'numbered',
        items: [
          "All official match dates and times will be communicated through the tournament's official channels.",
          'Team captains are responsible for checking schedules and informing their players.',
          'Teams must be ready to compete at their scheduled match time.',
          'Teams must ensure that their required players are available and ready to enter the match lobby.',
          'The maximum permitted waiting period is 10 minutes after the scheduled match time.',
          'If a team fails to appear or cannot field the required lineup within the 10-minute waiting period, the match may be declared a walkover.',
          'There is no additional grace period beyond the 10 minutes.',
          'Any scheduling conflict must be reported to the tournament organizers as early as possible.',
          'Deliberately delaying a match or repeatedly failing to follow the schedule may result in disciplinary action.',
        ],
      },
      {
        heading: '5.1 Walkover Procedure',
        style: 'numbered',
        items: [
          "The tournament organizers will verify the absent team's status.",
          'The absent team may be contacted through its registered captain.',
          'The maximum waiting period remains 10 minutes from the scheduled match time.',
          'If the team does not appear or cannot field a valid lineup within that period, the tournament organizers may award a walkover.',
          'Walkover points will follow the official points system displayed on the website.',
          'Forfeited match scores and any other consequences will be determined by the tournament organizers.',
          'The official result must be recorded and verified by the tournament organizers.',
        ],
      },
    ],
  },
  {
    id: 'substitutions',
    number: '06',
    title: 'Substitution Rules',
    summary: 'Registered substitutes only • Between games in BO3 and BO5 • Tell the organizers first',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Each team may use only its registered and approved substitutes.',
          'Substitutions are permitted between games in BO3 and BO5 series.',
          'Substitutions are not permitted during an active game.',
          'The team captain must notify the tournament organizers before making a substitution.',
          'The incoming substitute must be ready before the next game begins.',
          'A player who has been substituted out may return in a later game, provided the player remains eligible and the tournament organizers are informed.',
          'Substitutions must not be used to deliberately delay a match.',
          'Unregistered players are not permitted to participate without prior official approval.',
        ],
      },
    ],
  },
  {
    id: 'lobby',
    number: '07',
    title: 'Match Lobby and Game Conduct',
    summary: 'Registered accounts only • Follow match officials • No lobby disruption',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Match lobbies must be created or coordinated according to the instructions provided by the tournament organizers.',
          'All players must use their registered accounts.',
          'Players must follow the match arrangements and instructions provided by tournament officials.',
          'Unauthorized players must not enter or interfere with official match lobbies.',
          'Players must not intentionally disrupt lobby preparation or delay the start of a match.',
          'Participants must follow any additional match-specific instructions communicated by the tournament organizers.',
        ],
      },
    ],
  },
  {
    id: 'technical',
    number: '08',
    title: 'Pauses, Disconnections and Technical Issues',
    summary: 'Genuine issues only • Pauses need approval • No automatic rematch',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Players are responsible for ensuring that their devices and internet connections are suitable for competition.',
          'A pause may only be requested for a genuine technical issue.',
          'All pauses require approval from the tournament organizers or the appointed match official.',
          'The affected team must inform the match official as soon as the issue occurs.',
          'Players must not independently pause, restart, or otherwise interrupt a match without authorization.',
          'The match official will decide whether the match should remain paused, continue, or be restarted.',
          'A disconnection does not automatically entitle a team to a rematch.',
          "Technical problems caused by an individual player's device or internet connection do not automatically justify a restart.",
          'Deliberately disconnecting or disrupting a match to gain an advantage is prohibited.',
        ],
      },
    ],
  },
  {
    id: 'fair-play',
    number: '09',
    title: 'Fair Play and Competitive Integrity',
    summary: 'No cheating • No match fixing • No harassment',
    lead: 'The following activities are strictly prohibited:',
    blocks: [
      {
        style: 'bullets',
        items: [
          'Cheating, hacking, scripting, or using unauthorized third-party software.',
          'Exploiting unintended game bugs or glitches to obtain an unfair advantage.',
          'Account sharing or impersonation.',
          'Match fixing or intentionally losing.',
          'Colluding with another team to manipulate tournament outcomes.',
          'Using unregistered players.',
          "Deliberately disrupting an opponent's gameplay.",
          'Receiving unauthorized assistance during an active match.',
          'Harassment, discrimination, threats, or abusive behaviour towards players, officials, or other participants.',
          'Any action intended to undermine the fairness or integrity of the tournament.',
        ],
      },
    ],
    closing: ['The tournament organizers may investigate suspected violations and apply appropriate penalties.'],
  },
  {
    id: 'evidence',
    number: '10',
    title: 'Match Evidence and Result Verification',
    summary: 'Evidence is mandatory • Screenshots or video • Submit the same tournament day',
    lead: 'Match evidence is mandatory for every match.',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Every participating team must ensure that evidence of its matches is captured and available.',
          'Acceptable evidence includes screenshots and video recordings.',
          'Evidence must clearly show the relevant match result and participating teams.',
          'Evidence must be genuine and must not be manipulated to misrepresent the result.',
          'Teams must submit their match evidence before the end of the tournament day on which the match takes place.',
          "Team captains are responsible for ensuring that their team's evidence is submitted.",
          'The tournament organizers may request additional evidence when necessary.',
          'Teams must retain their evidence until the tournament organizers confirm that it is no longer required.',
          'Match results are subject to verification by the tournament organizers.',
          'Failure to provide requested evidence may result in delayed verification or disciplinary action.',
        ],
      },
    ],
  },
  {
    id: 'disputes',
    number: '11',
    title: 'Match Disputes and Complaints',
    summary: 'Captain submits • Include evidence • Organizer decisions are final',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Official match disputes should be submitted by the team captain or an authorized team representative.',
          'Disputes should be reported as soon as possible after the relevant match.',
          'Each complaint must include a clear explanation of the issue.',
          'Supporting screenshots, recordings, or other relevant evidence must be provided.',
          'The tournament organizers may review available match evidence and request additional information.',
          'Both affected teams may be asked to provide explanations.',
          'Deliberately submitting false evidence or misleading information is prohibited.',
          'The tournament organizers will review the circumstances and communicate their decision to the affected teams.',
          'Decisions made by the tournament organizers in resolving disputes are final.',
        ],
      },
    ],
  },
  {
    id: 'penalties',
    number: '12',
    title: 'Penalties and Disqualification',
    summary: 'Warnings • Forfeits • Suspension • Disqualification',
    lead: 'Depending on the severity and circumstances of a violation, the tournament organizers may apply one or more of the following penalties:',
    blocks: [
      {
        style: 'bullets',
        items: [
          'Official warning.',
          'Final warning.',
          'Match forfeit.',
          'Match disqualification.',
          'Suspension of an individual player.',
          'Team disqualification.',
          'Removal from the tournament.',
        ],
      },
    ],
    closing: [
      'Serious offences, including cheating, hacking, match fixing, and deliberate manipulation of tournament results, may result in immediate disqualification.',
      'The tournament organizers may consider the available evidence, severity of the offence, and any previous violations when determining an appropriate penalty.',
    ],
  },
  {
    id: 'communication',
    number: '13',
    title: 'Communication and Official Announcements',
    summary: 'Official channels only • Captains keep their team informed',
    blocks: [
      {
        style: 'numbered',
        items: [
          'Official schedules, results, announcements, and tournament updates will be communicated through designated tournament channels.',
          'Team captains are responsible for monitoring official communications.',
          'Captains must ensure that relevant information reaches their teammates.',
          'Participants should rely on official announcements rather than unofficial information.',
          'Any changes to match arrangements must be confirmed by the tournament organizers.',
        ],
      },
    ],
  },
  {
    id: 'authority',
    number: '14',
    title: 'Tournament Organizers and Final Authority',
    summary: 'Enforcement • Situations not covered here • Final interpretation',
    blocks: [
      {
        style: 'numbered',
        items: [
          'The tournament organizers are responsible for managing and enforcing the tournament regulations.',
          'The tournament organizers may investigate suspected rule violations.',
          'The tournament organizers may request evidence and explanations from participating teams.',
          'The tournament organizers will determine official walkover scores and other consequences where the rules leave the result to their discretion.',
          'The tournament organizers reserve the right to address situations not explicitly covered in this rulebook.',
          'Any additional decisions must be communicated to the affected participants.',
          'The final interpretation and enforcement of these tournament regulations rest with the tournament organizers.',
        ],
      },
    ],
  },
];
