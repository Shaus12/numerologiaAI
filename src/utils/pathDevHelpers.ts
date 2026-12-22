import { usePathStore, type PathBranch, type PathCheckIn } from '../../store/pathStore';
import rawSkeletons from '../data/pathSkeletons.json';

const SKELETONS: Record<string, Record<string, { title: string; intent: string }>> = rawSkeletons as any;

/**
 * Realistic answer sets tailored by branch for simulating user progression.
 */
const SAMPLE_ANSWERS: Record<PathBranch, { answers: Record<number, string>; notes: Record<number, string> }> = {
    career: {
        answers: {
            1: "I want to transition away from endless low-leverage meetings and lead projects that give me real autonomy.",
            2: "Tracked my hours: 45 hours total, over 18 hours in status meetings and administrative chatter.",
            3: "Emptying: back-to-back syncs without an agenda, micromanagement on daily tickets, context switching every 20 minutes.",
            4: "Energy: deep technical design, 1-on-1 mentoring that solves real problems, shipping actual code unblocked.",
            5: "The quiet cost: chronic exhaustion at night, zero headspace for big-picture strategic thinking.",
            6: "The boundary: no meetings before 11 AM to protect deep focus time.",
            7: "Week 1 review: my friction is around boundary collapse and lack of ownership.",
            8: "The story I'm dropping: 'If I don't say yes to every request, people will think I'm uncooperative.'",
            9: "Deleted unnecessary Slack notifications and unsubscribed from 4 channels that don't need my input.",
            10: "Said a graceful 'no' to leading a recurring weekly committee that doesn't align with my core mission.",
            11: "Forgiving myself for staying in a stagnant role longer than I should have.",
            12: "Releasing perfectionism: shipping 80% good work on non-critical administrative tasks.",
            13: "Cleared physical desk and archived 100+ stale desktop files.",
            14: "Week 2 review: lighter headspace and far less reactive panic during workdays.",
            15: "Blocked 2 hours every Tuesday and Thursday on calendar as non-negotiable focus time.",
            16: "Scheduled a 1-on-1 with my manager to redefine my quarterly deliverables.",
            17: "Created a template to deflect ad-hoc requests and route them through proper queue.",
            18: "Reached out to 2 industry peers for coffee chats on engineering leadership.",
            19: "Completed a comprehensive proposal for our next quarter architectural refactor.",
            20: "Practiced presenting my vision with clarity and conviction in today's demo.",
            21: "Week 3 review: moving from reactive to proactive has shifted my entire energy.",
            22: "Morning ritual: 10 minutes planning the 1 high-impact task before opening email.",
            23: "Evaluating weekly metrics: meeting time reduced from 21h down to 8h.",
            24: "Setting an evening shutdown routine to completely disconnect at 6:30 PM.",
            25: "Notice where old urges to overcommit resurfaced today and chose pause instead.",
            26: "Celebrated milestone with a nice dinner and celebrated the boundary wins.",
            27: "Documented the playbook so this workflow becomes automatic.",
            28: "Shared what worked with a colleague who was also struggling with overwhelm.",
            29: "Reflecting on where I stood on Day 1 versus today: night and day difference.",
            30: "Cycle closed: grounded, self-directed, and operating from intention rather than urgency.",
        },
        notes: {
            1: "Felt good to finally write it down plainly.",
            2: "Eye opening to see the actual hour count.",
            3: "Heavy to admit, but undeniably true.",
            4: "Felt a spark of motivation today.",
            5: "Awareness is setting in.",
            6: "Drafted the communication to the team.",
            7: "First full week completed with clarity.",
            8: "Relieved to let this go.",
            9: "Digital declutter helped my focus immediately.",
            10: "Felt nervous, but respected.",
            11: "Acceptance brings peace.",
            12: "Saves hours every week.",
            13: "Fresh start feel.",
            14: "Headspace is vastly better.",
            15: "Calendar defended.",
            16: "Constructive conversation.",
            17: "System is working.",
            18: "Great perspective.",
            19: "Proud of the quality.",
            20: "Strong reception.",
            21: "Action stage complete.",
            22: "High leverage habit.",
            23: "Huge win.",
            24: "Evening clarity.",
            25: "Caught myself in the act.",
            26: "Feeling grateful.",
            27: "Durable foundation.",
            28: "Reinforces my own practice.",
            29: "Confidence restored.",
            30: "Ready for the next chapter.",
        },
    },
    love_single: {
        answers: {
            1: "I keep choosing emotionally unavailable partners who seem intensely interested at first, then pull away when real vulnerability is required.",
            2: "Five needs: emotional consistency, active listening without defensiveness, shared financial transparency, reliable presence, and reciprocal effort.",
            3: "The pattern cost me two years of anxiety, second-guessing my own worth, and ignoring obvious red flags early on.",
            4: "I have about 8 to 10 hours a week where I can genuinely show up with presence and energy.",
            5: "The story: 'If I'm not endlessly accommodating, they will find someone easier.'",
            6: "My non-negotiable: clear communication within 24 hours when plans are made.",
            7: "Week 1 review: seeing that my past choices were seeking validation rather than true compatibility.",
            8: "Releasing the urge to text first when reciprocity isn't there.",
            9: "Deleted old chat archives and photos of connections that ran their course.",
            10: "Saying no to dates that feel like a lukewarm obligation.",
            11: "Forgiving myself for ignoring my intuition on previous relationships.",
            12: "Letting go of the fantasy timeline of where I 'should' be by now.",
            13: "Clearing bedroom space and making my home feel warm and complete for myself.",
            14: "Week 2 review: I feel whole on my own, not waiting for completion.",
            15: "Went to a local art opening solo and had genuine, unforced conversations.",
            16: "Expressed a direct preference on dinner plans without apologizing.",
            17: "Paused before responding to an ambiguous text and checked in with my body.",
            18: "Made a list of traits that make someone safe versus merely exciting.",
            19: "Turned down a second date politely because our values didn't align.",
            20: "Engaged in my favorite hobby with zero expectation of meeting someone.",
            21: "Week 3 review: boundary work feels natural rather than aggressive now.",
            22: "Starting each morning affirming that my peace is non-negotiable.",
            23: "Noticed loneliness without rushing to fill it with distraction.",
            24: "Connected deeply with close friends over dinner.",
            25: "Staying anchored in my standards when someone attractive reappears.",
            26: "Grateful for the self-trust I've rebuilt over these weeks.",
            27: "My new baseline: attraction must follow respect and reliability.",
            28: "Shared my boundary journey with my sister.",
            29: "Comparing Day 1's anxiety to today's calm: radical transformation.",
            30: "Cycle closed: open-hearted, discerning, and grounded in self-worth.",
        },
        notes: {
            1: "Truth hurts a bit, but freeing.",
            2: "Writing needs down gives clarity.",
            3: "No more wasted years.",
            4: "Realism about my time.",
            5: "Outdated narrative exposed.",
            6: "Simple standard.",
            7: "Foundation is solid.",
            8: "Holding back feels empowering.",
            9: "Phone is lighter.",
            10: "Energy preserved.",
            11: "Self-compassion practice.",
            12: "No rush.",
            13: "Loving my space.",
            14: "Inner peace.",
            15: "Fun evening out.",
            16: "Small win in assertiveness.",
            17: "Felt the urge and paused.",
            18: "Clarity on green flags.",
            19: "Proud of walking away clean.",
            20: "Joy in the present.",
            21: "Confidence is quiet.",
            22: "Morning grounding.",
            23: "Sat with the feeling.",
            24: "Rich friendships.",
            25: "Old trap avoided.",
            26: "Deep gratitude.",
            27: "Clear compass.",
            28: "Good connection.",
            29: "Unmistakable growth.",
            30: "Ready for healthy love.",
        },
    },
    love_rel: {
        answers: {
            1: "We talk past each other about domestic responsibilities and have lost the spontaneous warmth we used to share.",
            2: "Three things working: our shared humor, deep loyalty during crises, and mutual love for our home.",
            3: "The loop: one of us brings up a chore with frustration, the other becomes defensive, and we withdraw for 24 hours.",
            4: "Notice what happens when I soften my opening sentence instead of leading with criticism.",
            5: "The unspoken assumption: 'If they really loved me, they would anticipate what I need without me asking.'",
            6: "The appreciation expressed: thanked them genuinely for handling the grocery run yesterday.",
            7: "Week 1 review: seeing our loop as a shared puzzle rather than an enemy.",
            8: "Dropping the scoreboard of who did what chore this week.",
            9: "Releasing the silent treatment: choosing to speak up gently instead of sulking.",
            10: "Letting go of trying to change their morning moodiness.",
            11: "Forgiving a sharp comment made during a stressful moment last month.",
            12: "Releasing the fear of expressing a vulnerable need directly.",
            13: "Clearing physical clutter in our shared bedroom for calmer energy.",
            14: "Week 2 review: warmth has noticeably increased in our home.",
            15: "Initiated a 15-minute screen-free tea check-in after dinner.",
            16: "Listened to their stressful workday story without offering unsolicited advice.",
            17: "Planned a surprise date night with zero logistics discussion.",
            18: "Used 'I feel' statements during a minor disagreement about weekend plans.",
            19: "Cooked their favorite meal together with relaxed music.",
            20: "Held hands during an evening walk without talking about problems.",
            21: "Week 3 review: intimacy and physical touch have resurfaced naturally.",
            22: "Daily appreciation ritual: saying 1 specific thank you every morning.",
            23: "De-escalated a potential argument by asking for a 10-minute pause.",
            24: "Shared a future vision for our summer trip with excitement.",
            25: "Recognized their bid for connection and responded with presence.",
            26: "Celebrated how much lighter our evenings feel now.",
            27: "Agreed on a weekly check-in routine that both of us look forward to.",
            28: "Reflected together on how far we've come this month.",
            29: "Looking back at Day 1's frustration: we've rebuilt our safety net.",
            30: "Cycle closed: aligned, communicative, and choosing each other daily.",
        },
        notes: {
            1: "Good to acknowledge the gap.",
            2: "Gratitude for what remains strong.",
            3: "Saw the loop clearly today.",
            4: "Soft startup worked.",
            5: "Telepathy myth debunked.",
            6: "Saw them smile.",
            7: "Week 1 brought relief.",
            8: "Scoreboard thrown out.",
            9: "Maturity over pride.",
            10: "Letting them be.",
            11: "Forgiveness felt light.",
            12: "Vulnerability was received well.",
            13: "Room feels fresh.",
            14: "Atmosphere is so much softer.",
            15: "Connection without screens.",
            16: "Just listened. It helped.",
            17: "Fun evening.",
            18: "No defensiveness triggered.",
            19: "Laughter returned.",
            20: "Sweet simple moment.",
            21: "Solid foundation built.",
            22: "Small daily deposit.",
            23: "Pause saved the night.",
            24: "Shared anticipation.",
            25: "Turned toward them.",
            26: "Feeling deeply bonded.",
            27: "Ritual is set.",
            28: "They noticed the difference too.",
            29: "Gratitude for the shift.",
            30: "Grounded and loving.",
        },
    },
    growth: {
        answers: {
            1: "In 30 days, I want to trust my own judgment without seeking constant external validation and wake up with purposeful energy.",
            2: "Work takes 8h, but mindless doom-scrolling takes nearly 3h, leaving only scraps of time for reading or movement.",
            3: "When avoiding discomfort, I reflexively check social media notifications or refresh news feeds.",
            4: "Moments of presence: walking without podcasts, cooking in silence, journaling my thoughts.",
            5: "The old identity: 'The person who starts strong but abandons habits when life gets busy.'",
            6: "The micro-commitment: 10 minutes of journaling before touching my phone each morning.",
            7: "Week 1 review: baseline established; awareness of avoidance loops is already breaking the spell.",
            8: "Dropping the guilt of not finishing every book or project I ever started.",
            9: "Uninstalled 2 time-sink apps from my home screen.",
            10: "Said no to an invitation that didn't fit my values without fabricating an excuse.",
            11: "Forgiving younger self for decisions made in survival mode.",
            12: "Releasing the obsession with productivity hacking: doing less, better.",
            13: "Decluttered my personal desk and organized my notebook shelves.",
            14: "Week 2 review: my mental bandwidth is twice as clear as two weeks ago.",
            15: "Meditated for 15 minutes in total silence without checking the timer.",
            16: "Expressed an honest, polite disagreement in a group conversation.",
            17: "Spent 45 minutes on creative writing without judging the draft.",
            18: "Took a 2-hour digital detox walk in nature.",
            19: "Confronted a difficult email that I had postponed for two weeks.",
            20: "Read 30 pages of philosophy and wrote a summary in my journal.",
            21: "Week 3 review: self-discipline now feels like self-care, not punishment.",
            22: "Morning grounding routine is now completely automatic.",
            23: "Noticed an internal urge to procrastinate and took action within 5 seconds.",
            24: "Gave someone a compliment without expecting anything back.",
            25: "Reflected on resilience: handled an unexpected travel delay with total composure.",
            26: "Quiet evening of reading and tea: deeply content.",
            27: "Created my personal operating principles document for the coming year.",
            28: "Shared insights on habit formation with a close friend.",
            29: "Comparing Day 1's restlessness to today's calm confidence.",
            30: "Cycle closed: sovereign, purposeful, and living from internal alignment.",
        },
        notes: {
            1: "Clear compass set.",
            2: "Time audit was humbling.",
            3: "Addiction to distraction exposed.",
            4: "Silence is golden.",
            5: "Retiring the old story.",
            6: "10 minutes done.",
            7: "Week 1 done.",
            8: "Lighter shoulders.",
            9: "Friction applied to bad habits.",
            10: "Authenticity over people-pleasing.",
            11: "Compassion for past self.",
            12: "Quality over speed.",
            13: "Clean space.",
            14: "Focus is back.",
            15: "Stillness achieved.",
            16: "Voice found.",
            17: "Creative spark alive.",
            18: "Nature recharges me.",
            19: "Relief of crossing it off.",
            20: "Deep learning.",
            21: "Action phase triumph.",
            22: "Second nature.",
            23: "5-second rule worked.",
            24: "Kindness in action.",
            25: "Poise under pressure.",
            26: "Inner peace.",
            27: "Clear code to live by.",
            28: "Good dialogue.",
            29: "Proud of the shift.",
            30: "Firm baseline.",
        },
    },
    wellness: {
        answers: {
            1: "Chronic screen fatigue and erratic sleep hours are draining my vitality before the workday even starts.",
            2: "Energy log: morning 2/5, post-lunch 1.5/5, evening crash 2/5. Midday nutrition was too heavy.",
            3: "Sleep truth: I want to be in bed by 10:30 PM, but I stay on my phone until 12:45 AM.",
            4: "What recharges me: a 20-minute brisk walk, hydrating with electrolytes, and 8 hours of dark sleep.",
            5: "The narrative: 'I need caffeine and late-night scrolling to unwind from work stress.'",
            6: "The habit: phone charging across the room, lights out by 10:45 PM.",
            7: "Week 1 review: the link between sleep boundaries and morning vitality is undeniable.",
            8: "Dropping the second afternoon cup of coffee after 2 PM.",
            9: "Releasing high-sugar evening snacks that cause blood sugar spikes.",
            10: "Saying no to late-night screen bingeing.",
            11: "Forgiving myself for periods of neglected fitness.",
            12: "Letting go of aggressive all-or-nothing workout plans.",
            13: "Prepped water bottles and clean running shoes for the week.",
            14: "Week 2 review: sleeping better, resting heart rate down, morning fog fading.",
            15: "Walked 8,000 steps outdoors in morning sunlight.",
            16: "Drank 2.5L of water and noticed zero afternoon headache.",
            17: "Did 20 minutes of gentle yoga and spinal mobility.",
            18: "Ate a nourishing whole-food lunch with healthy fats and protein.",
            19: "Practiced 4-7-8 breathing when tension rose at 3 PM.",
            20: "Took an Epsom salt bath and read a book instead of watching TV.",
            21: "Week 3 review: body feels resilient and energy is steady throughout the day.",
            22: "Morning sunlight walk is now my non-negotiable anchor.",
            23: "Energy audit: morning 4/5, afternoon 3.5/5, evening 4/5. Massive turnaround.",
            24: "Cooked a fresh batch of balanced meals for the week.",
            25: "Listened to my body and took an active rest day without guilt.",
            26: "Celebrated consistent 8-hour sleep streaks.",
            27: "Refined my evening wind-down routine into a 15-minute ritual.",
            28: "Encouraged a friend to join for a weekend morning hike.",
            29: "Comparing Day 1's exhaustion to today's clear vitality.",
            30: "Cycle closed: attuned to bodily signals, well-rested, and energised for life.",
        },
        notes: {
            1: "Honest diagnosis.",
            2: "Clear pattern spotted.",
            3: "Bedtime boundary set.",
            4: "Simple remedies work best.",
            5: "Old excuse seen through.",
            6: "Bed by 10:45.",
            7: "Week 1 vitality up.",
            8: "No caffeine after 2pm.",
            9: "Cravings subsided.",
            10: "Screen out of bed.",
            11: "Body grace.",
            12: "Consistency beats intensity.",
            13: "Preparation done.",
            14: "Sleep score 88.",
            15: "Morning light feels amazing.",
            16: "Hydration matters.",
            17: "Spine feels loose.",
            18: "Sustained fuel.",
            19: "Instant calming.",
            20: "Deep relaxation.",
            21: "Steadiness returned.",
            22: "Anchor in place.",
            23: "High energy day.",
            24: "Kitchen smells good.",
            25: "Honoring fatigue.",
            26: "Sleep debt cleared.",
            27: "Ritual cemented.",
            28: "Great hike.",
            29: "Night and day difference.",
            30: "Vital and grounded.",
        },
    },
};

/**
 * Returns a realistic, thematic check-in for a given branch and day.
 */
export function getRealisticCheckIn(branch: PathBranch, day: number): { stepAnswer: string; text: string; score: number } {
    const branchData = SAMPLE_ANSWERS[branch] || SAMPLE_ANSWERS.growth;
    const skeleton = SKELETONS[branch]?.[String(day)];

    const stepAnswer =
        branchData.answers[day] ||
        (skeleton ? `Focusing on ${skeleton.title.toLowerCase()}: completed my intention for today.` : `Day ${day} reflection completed.`);

    const text =
        branchData.notes[day] ||
        `Felt meaningful progress on Step ${day}.`;

    // Organic scores between 3 and 5
    const scorePatterns = [4, 4, 3, 5, 4, 4, 5, 4, 3, 4, 5, 4, 5, 5];
    const score = scorePatterns[(day - 1) % scorePatterns.length];

    return { stepAnswer, text, score };
}

/**
 * Dev Helper: Jumps to any step 1–30.
 */
export function devJumpToStep(day: number): void {
    const clamped = Math.min(30, Math.max(1, Math.round(day)));
    const state = usePathStore.getState();
    usePathStore.setState({
        currentDay: clamped,
        isStarted: true,
        // Ensure branch is set
        branch: state.branch || 'growth',
    });
}

/**
 * Dev Helper: Simulates "tomorrow" so the next step unlocks immediately.
 */
export function devSimulateTomorrow(): void {
    usePathStore.setState({
        lastCompletedDateKey: null,
    });
}

/**
 * Dev Helper: Fills realistic history for all previous days (1..targetDay - 1),
 * sets currentDay to targetDay, and unlocks targetDay for immediate testing.
 */
export function devFillRealisticHistory(targetDay: number, branchOverride?: PathBranch): void {
    const clamped = Math.min(30, Math.max(1, Math.round(targetDay)));
    const state = usePathStore.getState();
    const branch = branchOverride || state.branch || 'growth';

    const nextCheckIns: Record<number, PathCheckIn> = { ...state.checkIns };
    const nextCompleted: number[] = [...state.completedDays];

    const now = Date.now();

    for (let d = 1; d < clamped; d++) {
        if (!nextCompleted.includes(d)) {
            nextCompleted.push(d);
        }
        // Always populate or refresh with realistic data
        const fake = getRealisticCheckIn(branch, d);
        nextCheckIns[d] = {
            day: d,
            score: fake.score,
            stepAnswer: fake.stepAnswer,
            text: fake.text,
            completedAt: new Date(now - (clamped - d) * 86400000).toISOString(),
        };
    }

    nextCompleted.sort((a, b) => a - b);

    usePathStore.setState({
        branch,
        currentDay: clamped,
        completedDays: nextCompleted,
        checkIns: nextCheckIns,
        lastCompletedDateKey: null, // Unlocks target day immediately
        isStarted: true,
        isCompleted: clamped > 30,
        startDate: state.startDate || new Date(now - (clamped - 1) * 86400000).toISOString(),
    });
}

/**
 * Dev Helper: Populates all 30 days and marks path complete.
 */
export function devFillAllThirtyDays(branchOverride?: PathBranch): void {
    const state = usePathStore.getState();
    const branch = branchOverride || state.branch || 'growth';
    const nextCheckIns: Record<number, PathCheckIn> = {};
    const nextCompleted: number[] = [];
    const now = Date.now();

    for (let d = 1; d <= 30; d++) {
        nextCompleted.push(d);
        const fake = getRealisticCheckIn(branch, d);
        nextCheckIns[d] = {
            day: d,
            score: fake.score,
            stepAnswer: fake.stepAnswer,
            text: fake.text,
            completedAt: new Date(now - (31 - d) * 86400000).toISOString(),
        };
    }

    usePathStore.setState({
        branch,
        currentDay: 30,
        completedDays: nextCompleted,
        checkIns: nextCheckIns,
        lastCompletedDateKey: '2020-01-01',
        isStarted: true,
        isCompleted: true,
        startDate: state.startDate || new Date(now - 30 * 86400000).toISOString(),
    });
}

/**
 * Dev Helper: Resets the path back to Day 1 with an optional branch.
 */
export function devResetPath(branchOverride?: PathBranch): void {
    const state = usePathStore.getState();
    const branch = branchOverride || state.branch || 'growth';
    usePathStore.setState({
        branch,
        currentDay: 1,
        completedDays: [],
        checkIns: {},
        milestoneReviews: {},
        lastCompletedDateKey: null,
        isStarted: true,
        isCompleted: false,
        startDate: new Date().toISOString(),
    });
}

/**
 * Dev Helper: Changes active branch and preserves existing history or adjusts.
 */
export function devSwitchBranch(newBranch: PathBranch): void {
    usePathStore.setState({
        branch: newBranch,
        isStarted: true,
    });
}

/**
 * Dev Helper: Clears all cached milestone reviews so they can be regenerated.
 */
export function devClearMilestones(): void {
    usePathStore.getState().clearMilestoneReviews();
}

