// How Free-Response Question 3 (Business Concept Application) works, in this app's own words,
// following the format of the sample question and scoring guidelines in the Fall 2026 CED.
module.exports = {
  title: "FRQ 3: Business Concept Application",
  facts: [
    ["What it is", "One question about a fictional business that is gathering evidence to plan its strategy. It usually comes with one or two figures."],
    ["Points", "3 points, 1 for each part. It is worth 5% of the AP score."],
    ["Time", "About 12–13 minutes, inside the 65-minute block it shares with FRQ 2 (Personal Finance) and FRQ 4 (Business Decision)."],
    ["Skill", "Skill Category 1, Concept Application: describe concepts, interpret data, and explain how a business pursues its goals."],
    ["Official example", "In the CED, the sample FRQ 3 is on pages 251–252, and its scoring guidelines are on pages 271–273."]
  ],
  parts: [
    {id: "A", prompt: "Describe a market research method the business employed to gather the information represented in the scenario.",
      how: "Name the method and say what it involves, using details from the scenario. Saying whether it is primary or secondary research makes the description stronger.",
      list: ["Secondary-source research: existing information from outside sources (industry reports, websites, government data, rivals’ published financial statements)", "Survey: questions answered by many people; quantitative", "Focus group or interview: in-depth discussion with a few people; qualitative; follow-up questions", "Observation: watching real behavior in a natural setting without changing anything", "Experiment or A/B test: comparing real responses to two alternatives, often assigned at random"]},
    {id: "B", prompt: "Describe a finding revealed by the research.",
      how: "State one specific, accurate fact the research revealed. Use numbers and names from the figures. Comparisons work well (“X is twice Y”), but a single accurate data point also earns the point.",
      list: ["Read the figure titles and labels before choosing a number.", "Copy numbers exactly, including units (%, $, thousands).", "Name who or what the number is about."]},
    {id: "C", prompt: "Explain how the business could use a finding from the research to achieve a business goal.",
      how: "Connect three things: a finding, an action, and a goal. Finding: point to the data. Action: say what the business would do (set a price, position the product, pick a target segment, choose hours, a channel, or a promotion). Goal: explain how that action helps, for example attracting customers, gaining market share, achieving competitive advantage, increasing revenue or profit, or keeping customers.",
      list: ["Template: “Because [finding], [business] could [action], which would [goal] because [reason].”", "Use the goal stated in the scenario when there is one.", "One well-explained idea is enough. More ideas don’t earn more points."]}
  ],
  lose: [
    "Vague methods such as “they did research.” Say how the information was gathered.",
    "Calling a chart or a graph a research method.",
    "Describing a method or a finding that isn’t in the scenario.",
    "Misreading a number or mixing up two businesses or groups in the figures.",
    "In Part C: an action with no finding, a finding with no action, or no explanation of how the action reaches a goal."
  ],
  verbs: [
    ["Identify", "Point out or provide information about something, without elaborating."],
    ["Describe", "Give the relevant characteristics of a specific topic or concept."],
    ["Explain", "Show how or why something happens, using evidence and reasoning."],
    ["Compare", "Describe similarities and/or differences."],
    ["Recommend", "State a course of action and support it with evidence."]
  ]
};
