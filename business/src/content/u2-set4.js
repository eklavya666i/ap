// Unit 2 (Marketing) · Practice Set 4
module.exports = {
  set: 4,
  stims: {
    u2s4a: {
      title: "Coastline Supply",
      text: [
        "Coastline Supply is a hardware store in a small Gulf Coast town. It buys portable generators made by several manufacturers from a regional wholesaler and sells them to local households. Coastline pays the wholesaler $520 for each 5,000-watt generator and pays another $30 per generator for shipping and handling. Its regular price is $650.",
        "Last September, a hurricane warning was issued for the town on Wednesday morning, and the storm reached the town on Friday, when the store was closed. The figure shows Coastline’s generator sales that week."
      ],
      figs: [
        {type: "bar", title: "Figure 1. Generators Sold per Day at Coastline Supply During the Week of the Hurricane", cats: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], series: [{name: "Generators sold", vals: [3, 4, 35, 48, 0, 20, 12]}], fmt: "n", ylab: "Generators sold", xlab: "Day", note: "Wednesday: hurricane warning issued. Friday: hurricane reached the town; store closed."}
      ]
    },
    u2s4b: {
      title: "KleanKicks",
      text: [
        "KleanKicks sells a $25 sneaker-cleaning kit online and in sporting-goods stores. Last spring, it ran a four-week marketing campaign using the four promotional tools shown in the table."
      ],
      figs: [
        {type: "table", title: "KleanKicks Spring Campaign Results", cols: ["Promotional tool", "Cost", "People reached", "Kits sold"], rows: [
          ["Radio ads on a local station (media advertising)", "$6,000", "80,000", "150"],
          ["Email to past customers (direct marketing)", "$600", "12,000", "240"],
          ["Buy-one-get-one-half-off coupon in stores (sales promotion)", "$3,000", "20,000", "400"],
          ["Social media video ads targeted to sneaker collectors (digital advertising)", "$2,400", "30,000", "300"]
        ]}
      ]
    },
    u2s4c: {
      title: "Glow Smart Bottle",
      text: [
        "Glow is a startup developing a smart water bottle that lights up to remind its owner to drink and tracks water intake in a phone app. Glow’s per-unit cost is $28. Its founders hypothesized that office workers would be the bottle’s best target customers.",
        "First, Glow held three focus groups with a total of 24 office workers. Most participants liked the idea, but several said the lights would be “distracting in meetings,” and many said they would not pay more than $30.",
        "Next, Glow ran an online survey of 1,200 adults: 500 office workers, 400 college students, and 300 people who work out at a gym at least three times a week. Each respondent was shown the bottle and asked whether they would buy it at a given price. The results are shown in the figure."
      ],
      figs: [
        {type: "bar", title: "Figure 1. Percentage of Respondents Who Would Buy the Glow Bottle, by Price", cats: ["Office workers", "College students", "Gym-goers"], series: [{name: "At $25", vals: [46, 52, 61]}, {name: "At $45", vals: [14, 18, 43]}], fmt: "%", ylab: "Percent who would buy", xlab: "Group"}
      ]
    }
  },
  qs: [
    // ---------- Questions 1–4: Coastline Supply ----------
    {id: "u2s4-01", ek: "2.5.C.2", k: "1.C", d: 1, st: "u2s4a", pf: 1,
      q: "As demand surged on Thursday, Coastline’s manager considered raising the generator price to $1,100. Why would doing so likely be illegal in many U.S. states?",
      c: [["Raising prices on goods in high demand because of a crisis is price gouging.", "Price gouging laws protect consumers from sharp price increases on goods they urgently need during emergencies such as hurricanes."],
        ["Charging different customers different prices based on a protected status is price discrimination.", "The manager would raise the price for everyone, not for one protected group."],
        ["Agreeing with rival stores on a price is collusion.", "Coastline would be acting alone. Collusion requires an agreement among competitors."],
        ["Any price above per-unit cost is illegal during an emergency.", "Businesses may still earn a profit during emergencies. What many states ban is raising prices because of the crisis."]]},
    {id: "u2s4-02", ek: "2.2.A.6", k: "1.B", d: 1, st: "u2s4a",
      q: "Which of the following conclusions is supported by the data in the figure?",
      c: [["Wednesday and Thursday sales together exceeded sales on the other five days combined.", "Wednesday and Thursday: 35 + 48 = 83. Other days: 3 + 4 + 0 + 20 + 12 = 39. The timing of the warning, a situational influence, drove the surge."],
        ["Coastline’s generator sales peaked after the hurricane had already reached the town on Friday.", "Sales peaked on Thursday, the day before the storm arrived."],
        ["Coastline sold a total of 48 generators during the entire week of the hurricane.", "48 is Thursday’s total alone. The week’s total is 122."],
        ["Coastline sold more generators on Saturday, after the storm, than it did on Wednesday.", "Saturday’s 20 sales were fewer than Wednesday’s 35."]]},
    {id: "u2s4-03", ek: "2.6.A.4", k: "1.A", d: 1, st: "u2s4a",
      q: "Coastline buys generators from a regional wholesaler and sells them to local households. In this marketing channel, Coastline is acting as",
      c: [["a retailer, an intermediary in an indirect channel", "Indirect channels include intermediaries such as wholesalers and retailers. Coastline buys from a wholesaler and sells to households, the role of a retailer."],
        ["the manufacturer, selling directly to final customers", "Coastline does not make the generators. Several manufacturers do."],
        ["a wholesaler, selling products only to other businesses", "Coastline buys from the wholesaler and sells to households, not to other businesses."],
        ["the final customer, the last stop in the supply chain", "The final customers are the households that use the generators."]]},
    {id: "u2s4-04", ek: "2.5.A.2", k: "1.B", d: 2, st: "u2s4a", fix: 1, a: 0,
      q: "At its regular price, what is Coastline’s per-unit profit on a generator, and what was its total profit on Thursday’s generator sales?",
      c: [["$100 per generator; $4,800 total", "Per-unit cost = $520 + $30 = $550. Per-unit profit = $650 − $550 = $100. Thursday: 48 × $100 = $4,800."],
        ["$100 per generator; $31,200 total", "$31,200 is Thursday’s revenue (48 × $650), not its profit."],
        ["$130 per generator; $6,240 total", "This leaves out the $30 shipping and handling cost. Per-unit cost includes everything needed to get the product to the customer."],
        ["$550 per generator; $26,400 total", "$550 is Coastline’s per-unit cost, not its profit."]]},

    // ---------- Questions 5–8 ----------
    {id: "u2s4-05", ek: "2.1.B.1", k: "1.A", d: 1, st: null,
      q: "A gym sorts potential members into groups such as “college students on a budget,” “busy parents who want early-morning classes,” and “retirees seeking low-impact exercise.” This process is called",
      c: [["market segmentation", "Market segmentation groups potential customers by shared demographic and psychographic characteristics so a business can understand each group’s needs and wants."],
        ["price discrimination", "Price discrimination is charging different groups different prices for the same product. The gym is grouping customers, not pricing them."],
        ["product positioning", "Positioning shapes how customers see a product compared with rivals. Grouping customers comes first."],
        ["secondary-source research", "Secondary research gathers existing data from outside sources. Sorting customers into groups is segmentation."]]},
    {id: "u2s4-06", ek: "2.1.C.1", k: "3.B", d: 1, st: null,
      q: "A bakery’s sales have dropped since a rival bakery opened nearby. Which action would most directly strengthen the bakery’s relationships with its existing customers?",
      c: [["Starting a rewards program with a free pastry after every tenth purchase", "Rewards programs for frequent buyers and opportunities for customer feedback are tactics businesses use to build strong customer relationships and loyalty."],
        ["Raising prices on all items to signal that its pastries are higher in quality than the rival’s", "Higher prices could push existing customers toward the rival."],
        ["Buying a billboard on the highway outside town that shows photos of its best-selling pastries", "A billboard sends one message to everyone who drives by. It doesn’t build relationships with current customers."],
        ["Dropping its best-selling items to cut costs", "Removing favorite items would likely drive loyal customers away."]]},
    {id: "u2s4-07", ek: "2.2.C.4", k: "1.A", d: 1, st: null, pf: 1,
      q: "An online store shows “Rated 4.8 stars by 12,000 customers” and a “Bestseller” badge next to a backpack. Which principle of influence is the store using?",
      c: [["Consensus", "The consensus principle says people tend to follow what others do. Promoting positive feedback from many customers creates the sense that most people like the product."],
        ["Authority", "Authority uses experts or credentials. Ratings from ordinary customers are not expert endorsements."],
        ["Reciprocity", "Reciprocity offers something free so people feel they owe something back. Nothing is given away here."],
        ["Unity", "Unity builds a sense of belonging to an exclusive group. Star ratings show what the crowd thinks."]]},
    {id: "u2s4-08", ek: "2.2.C.7", k: "1.C", d: 2, st: null,
      q: "A sporting-goods ad says, “You’re a runner. Runners don’t skip training days. Gear up with our training shoes.” Which principle of influence does the ad use, and how?",
      c: [["Consistency: it appeals to the reader’s self-image as a runner.", "The consistency principle says people tend to act in ways that match their self-image. The ad links buying the shoes to being a dedicated runner."],
        ["Scarcity: it suggests that the shoes are in short supply and may sell out soon.", "The ad says nothing about limited supply or time."],
        ["Liking: it features a famous athlete whom the target customer admires and relates to.", "No celebrity or relatable person appears in the ad. The appeal is to the reader’s own identity."],
        ["Reciprocity: it offers a free gift with each purchase.", "No gift or free sample is offered."]]},

    // ---------- Questions 9–12: KleanKicks ----------
    {id: "u2s4-09", ek: "2.1.C.2", k: "1.B", d: 2, st: "u2s4b",
      q: "Which promotional tool had the lowest marketing cost per kit sold, and what most likely explains that result?",
      c: [["The email to past customers, at $2.50 per kit, since existing customers cost less to reach and buy again", "$600 ÷ 240 kits = $2.50 per kit, the lowest of the four. Strong customer relationships can lower acquisition costs because satisfied customers buy again."],
        ["The radio ads, at $40.00 per kit, because they reached the most people of any tool in the campaign", "$6,000 ÷ 150 = $40.00 per kit, the highest cost per kit, not the lowest. Reaching many people did not produce many sales."],
        ["The in-store coupon, at $7.50 per kit, because it sold more kits than any of the other three promotional tools", "The coupon sold the most kits, but $7.50 per kit is three times the email’s $2.50."],
        ["The social media ads, at $0.08 per kit, because targeted digital ads are almost free for a business to run", "$0.08 is the cost per person reached ($2,400 ÷ 30,000), not per kit sold. Per kit, it was $2,400 ÷ 300 = $8.00."]]},
    {id: "u2s4-10", ek: "2.7.A.6", k: "1.C", d: 1, st: "u2s4b",
      q: "Which tool sold the most kits, and which feature of that tool most likely explains its result?",
      c: [["The in-store coupon, because sales promotions encourage quick buying decisions", "The coupon sold 400 kits, the most of any tool. Sales promotions such as discounts and coupons encourage faster customer decisions."],
        ["The radio ads, because media advertising gives each listener detailed, personalized information", "The radio ads sold only 150 kits. Media advertising sends the same message to everyone and is not personalized."],
        ["The email, because direct marketing reaches the largest audience at the same time", "The email reached the fewest people (12,000), and it sold 240 kits, fewer than the coupon."],
        ["The social media ads, because digital ads are a form of public relations", "The social media ads sold 300 kits, fewer than the coupon, and ads are not public relations."]]},
    {id: "u2s4-11", ek: "2.3.D.3", k: "4.A", d: 1, st: "u2s4b",
      q: "KleanKicks wants to show its investors how the number of kits sold compares across the four promotional tools. Which data visualization is most appropriate?",
      c: [["A bar chart with one bar for each tool’s kits sold", "Bar charts are used to compare individual data points, such as results for different tools."],
        ["A line graph connecting the four tools in the order listed", "Line graphs show trends over time. The four tools ran at the same time, so there is no trend to show."],
        ["A pie chart of each tool’s cost per kit sold", "Costs per kit are not parts of one whole, so a pie chart would be misleading. It also wouldn’t show kits sold."],
        ["A stacked bar chart with a single bar showing the campaign’s total cost", "A single bar of total cost does not compare kits sold across the tools."]]},
    {id: "u2s4-12", ek: "2.7.B.3", k: "3.B", d: 2, st: "u2s4b",
      q: "For next year’s campaign, KleanKicks wants to learn which messages make sneaker collectors most likely to buy. Which tool would best help it gather this information?",
      c: [["Targeted social media ads, because they show how people respond to each message", "Digital marketing tools collect big data on how customers respond to marketing and what makes them more likely to buy. KleanKicks can compare messages and track results."],
        ["Radio ads, because traditional media advertising records which of its listeners buy the product", "Radio ads cannot track which listeners responded or bought."],
        ["Billboards, because they let a business personalize its message for each viewer", "A billboard shows the same message to everyone and collects no data."],
        ["Press releases, because public relations is mainly used to complete specific sales", "Public relations builds a favorable image. It does not test messages or track buying."]]},

    // ---------- Questions 13–16 ----------
    {id: "u2s4-13", ek: "2.2.A.5", k: "3.A", d: 1, st: null, pf: 1,
      q: "Two friends earn the same salary, but one spends much more on clothing. She explains that everyone at her office dresses stylishly and she wants to fit in. Which factor most directly explains her higher clothing spending?",
      c: [["A social factor: her coworkers’ norms shape what she thinks she should buy", "Social and cultural factors, such as peers and social status, influence what people consider acceptable or desirable to buy."],
        ["A personal factor: she has a higher income", "The friends earn the same salary, so income doesn’t explain the difference."],
        ["A situational factor: store lighting and music", "Nothing suggests store conditions are the cause. She points to her coworkers."],
        ["A legal factor: a consumer protection law requires workers to dress stylishly", "No law requires stylish clothing. The pressure comes from her peers."]]},
    {id: "u2s4-14", ek: "2.3.C.9", k: "2.B", d: 1, st: null,
      q: "A snack company’s taste tests and surveys showed strong interest in a spicy pickle-flavored chip, but the chip sold poorly after it launched. Which statement best explains this outcome?",
      c: [["Research lowers risk but can’t always predict how customers will respond.", "Even with research, businesses can’t always predict customer and market responses. They often must decide with limited, unclear, or contradictory data."],
        ["Primary-source research is never useful for new products.", "Primary research is widely used to test new products. It just doesn’t guarantee success."],
        ["The company should have used only secondary-source research, which always predicts sales correctly.", "No research method always predicts sales correctly."],
        ["Taste tests are a type of secondary-source research.", "Taste tests gather new, first-hand data, so they are primary research."]]},
    {id: "u2s4-15", ek: "2.3.A.4", k: "1.C", d: 1, st: null,
      q: "A cereal brand that has sold well for 30 years surveys its customers every year about their changing tastes and health concerns. Which purpose of market research does this best illustrate?",
      c: [["Tracking customers’ changing needs to find ways to innovate and keep market share", "Businesses with existing products use research to track changing needs and wants, spot chances for innovation, and keep or grow market share."],
        ["Testing whether a brand-new product can be built with the company’s available resources and technology", "That is feasibility for a new product. This cereal has existed for 30 years."],
        ["Estimating the total market size, in dollars, for a cereal that does not exist yet", "The product already exists, and the survey asks about tastes, not market size."],
        ["Setting prices based only on per-unit cost", "The survey is about tastes and health concerns, not costs."]]},
    {id: "u2s4-16", ek: "2.4.B.3", k: "1.A", d: 1, st: null,
      q: "A clothing company registers its company name and mountain-shaped logo with the government so that rivals cannot use them. The company is",
      c: [["trademarking elements of its brand identity", "A brand identity can be conveyed through a name, symbol, or design, and businesses often protect these by trademarking them."],
        ["patenting a new process for manufacturing its clothing", "Patents protect inventions such as processes. Names and logos are protected by trademarks."],
        ["conducting secondary-source research", "Registering a logo is not research."],
        ["using penetration pricing", "Penetration pricing is a pricing strategy, unrelated to protecting a logo."]]},

    // ---------- Questions 17–20: Glow ----------
    {id: "u2s4-17", ek: "2.3.C.4", k: "1.C", d: 2, st: "u2s4c",
      q: "Why did Glow follow its focus groups with a large online survey?",
      c: [["Focus groups give in-depth views from a few people; a survey shows what a large population thinks.", "Businesses use focus groups for detailed opinions and follow-up discussion, and surveys when they need a large amount of quantitative data that reflects a population."],
        ["Focus groups produce only quantitative data, so Glow needed a survey to collect qualitative data in people’s own words.", "This is reversed: focus groups produce qualitative data, and surveys produce quantitative data."],
        ["Online surveys allow follow-up questions and group discussion that focus groups do not allow.", "Follow-up questions and discussion are strengths of focus groups, not online surveys."],
        ["Surveys measure customers’ actual behavior in a natural environment.", "Surveys record what people say they would do. Observing actual behavior in a natural setting is observation."]]},
    {id: "u2s4-18", ek: "2.3.C.2", k: "2.B", d: 3, st: "u2s4c",
      q: "Based on the figure and Glow’s $28 per-unit cost, which conclusion about Glow’s hypothesis is best supported?",
      c: [["It is not supported: at a profitable $45, gym-goers were about three times as likely as office workers to buy.", "At $45 (above the $28 cost), 43% of gym-goers would buy versus 14% of office workers, about three times as many. Office workers are not the best target."],
        ["The data support the hypothesis, because office workers made up the largest group of the 1,200 adults surveyed.", "The size of a group in the sample says nothing about how much that group wants the product."],
        ["The data support the hypothesis, because 46% of office workers said they would buy the bottle at $25.", "$25 is below the $28 per-unit cost, so each sale would lose money. Gym-goers were also more likely to buy at $25 (61%)."],
        ["The data show that no group of respondents would buy the bottle at any price above Glow’s per-unit cost.", "43% of gym-goers and 18% of college students would buy at $45, which is above the $28 cost."]]},
    {id: "u2s4-19", ek: "2.4.A.5", k: "4.B", d: 2, st: "u2s4c",
      q: "Glow decides to target gym-goers. Which message best positions the bottle against rival products for this target customer?",
      c: [["“The only bottle that syncs with your workout tracker and lights up when you need to drink.”", "Product positioning shapes how target customers see a product compared with rivals. This message speaks to gym-goers’ needs and claims a feature rivals lack."],
        ["“A bottle designed for long meetings, with lights you can switch off so they won’t distract coworkers.”", "This message speaks to office workers, the group Glow decided not to target."],
        ["“The cheapest smart bottle on the market: just $25.”", "$25 is below Glow’s $28 per-unit cost, and gym-goers showed they would pay more."],
        ["“A bottle that holds water.”", "This message gives no reason to choose Glow over any other bottle."]]},
    {id: "u2s4-20", ek: "2.4.A.6", k: "1.A", d: 1, st: "u2s4c",
      q: "After choosing gym-goers as its target customers, Glow moves into the production stage. What should be Glow’s main focus during this stage?",
      c: [["Building the bottle and matching production levels to expected demand", "The production stage focuses on building the product, using feedback from the design stage, setting up the production process and supply chain, and matching production to demand."],
        ["Generating new product ideas through brainstorming and research and development", "Generating ideas is the ideation stage, the first stage of product development."],
        ["Testing the product idea with potential customers to see whether demand is strong enough", "Testing demand with potential customers is the validation stage."],
        ["Taking orders and distributing the final product to customers", "Taking orders and distributing the final product is the launch stage, which comes after production."]]},

    // ---------- Questions 21–24 ----------
    {id: "u2s4-21", ek: "2.5.A.2", k: "3.C", d: 1, st: null,
      q: "A food truck sells tacos for $4.00 each. Its per-unit cost is $4.25. Which statement best evaluates this price?",
      c: [["The price is not profitable: each taco sold loses $0.25.", "A product is not profitable if its price is equal to or lower than its per-unit cost. Here the truck loses $0.25 on every taco."],
        ["The price is profitable, because a low price always increases market share.", "A low price may win customers, but selling below cost loses money on every sale."],
        ["The price earns $4.00 in profit on each taco.", "$4.00 is the revenue from one taco. Profit is $4.00 − $4.25 = −$0.25."],
        ["The price is illegal, because it is below per-unit cost.", "No law says a price must be above cost. The problem is profitability, not legality."]]},
    {id: "u2s4-22", ek: "2.5.A.4", k: "3.D", d: 2, st: null,
      q: "A new phone-case company’s cases are nearly identical to those of five established rivals, which charge $20 to $22. The company wants to gain market share quickly but cannot afford to sell below its $12 per-unit cost. Which price is the best choice?",
      c: [["$19, slightly below rivals’ prices, accepting a lower per-unit profit to win customers", "When a product lacks differentiated features, a business may price at or below rivals to gain market share at the expense of per-unit profit. $19 still earns $7 per case."],
        ["$30, because value-based pricing works best for products without distinguishing features", "Value-based pricing suits highly differentiated products. A case nearly identical to rivals’ won’t sell at $30."],
        ["$10, because penetration pricing must always be set below per-unit cost", "Penetration pricing may go below cost, but it doesn’t have to, and the company cannot afford to lose money on each case."],
        ["$21, a price agreed on with the five rivals", "Agreeing on prices with competitors is collusion, which is illegal in the U.S."]]},
    {id: "u2s4-23", ek: "2.6.B.1", k: "3.C", d: 1, st: null,
      q: "A farm that grows organic strawberries is deciding whether to sell at its own roadside stand or through a regional grocery chain. Which set of criteria should the farm compare to make this decision?",
      c: [["Each channel’s costs and potential profit, customer experience, and reach to target customers", "Businesses choose channels by comparing costs and potential profitability, the customer experience, and each channel’s ability to deliver the product to target customers."],
        ["Only which channel pays the farm the highest price per pound of strawberries, since price is all that matters", "Price per pound matters, but so do volume, costs, customer experience, and reach."],
        ["Only which channel requires the least time and effort from the farm’s owners and their family", "Effort is one consideration, but it ignores profit and reach."],
        ["Which channel lets the farm avoid doing any market research", "No channel removes the need to understand customers."]]},
    {id: "u2s4-24", ek: "2.7.A.3", k: "3.B", d: 1, st: null,
      q: "A national fast-food chain is launching a new $3 breakfast sandwich. Which promotional approach best fits this routine, low-cost purchase?",
      c: [["Media advertising, such as TV and streaming ads that reach many people with one message", "For routine purchases, messages delivered through mass media are usually enough. Media advertising reaches a large number of people with the same message at the same time."],
        ["Personal selling, with a salesperson giving each customer a detailed demonstration of the sandwich", "Detailed personal interaction suits consequential purchases, not a $3 sandwich."],
        ["Public relations alone, since public relations is mainly used to complete individual sales", "Public relations builds a favorable image. It is not mainly used to complete individual sales."],
        ["No promotion, because marketing never influences routine purchases", "Routine purchases are strongly influenced by advertising, which is why fast-food chains advertise so much."]]}
  ],
  frq: {
    id: "frq-u2-4",
    title: "Rally Point plans an indoor pickleball center",
    method: "Observation and focus groups",
    scenario: [
      "Rally Point plans to open an indoor pickleball center with eight courts in Riverton, a city where pickleball is growing quickly. Rally Point’s founders want to set the center’s hours and prices in a way that attracts customers and makes the business profitable.",
      "For two weeks in March, Rally Point’s team counted how many people were playing at Riverton’s three busiest public outdoor courts every hour from 7 a.m. to 9 p.m., noting whether each player appeared to be younger or older than 55. The team also held two focus groups with 10 local players each and asked what would make them pay to play indoors. Figure 1 shows the average number of players per hour on weekdays at the three public courts. Figure 2 summarizes what focus-group participants said."
    ],
    figs: [
      {type: "sbar", title: "Figure 1. Average Weekday Players per Hour at Riverton’s Three Busiest Public Courts", cats: ["7–9 a.m.", "9–11 a.m.", "11 a.m.–1 p.m.", "1–3 p.m.", "3–5 p.m.", "5–7 p.m.", "7–9 p.m."], series: [{name: "Ages 55 and older", vals: [38, 46, 24, 12, 10, 9, 4]}, {name: "Under 55", vals: [10, 8, 9, 6, 14, 36, 30]}], fmt: "n", ylab: "Players per hour", xlab: "Time of day", totals: 1},
      {type: "table", title: "Figure 2. Focus-Group Themes (20 participants)", cols: ["What participants said", "Participants who said it"], rows: [
        ["They want to play when it rains or is too hot outside", "17"],
        ["They often wait more than 30 minutes for a court at busy times", "14"],
        ["They would pay up to $10 per visit to reserve a court", "12"],
        ["They want lessons for beginners", "9"],
        ["They want a place to socialize after games", "7"]
      ]}
    ],
    biz: "Rally Point",
    goalHint: "The scenario names the goals: attract customers and make the business profitable.",
    parts: [
      {id: "A", verb: "Describe", prompt: "Describe a market research method Rally Point employed to gather the information represented in the scenario.",
        need: "Describe either method. Observation: counting real players’ behavior in a natural setting. Focus groups: small-group discussions that give in-depth, qualitative answers.",
        check: ["I named a method (observation or focus groups).", "I described what it involves.", "I tied it to the scenario: counting players at public courts, or the two groups of 10 players."],
        earn: [
          "Rally Point used observation: its team watched three public courts every hour for two weeks and counted how many people of each age group were playing, recording real behavior in a natural setting.",
          "Rally Point held focus groups, small group discussions with 10 local players each, to get in-depth answers about what would make them pay to play indoors.",
          "The team did primary-source research by counting players at public courts and by asking players in focus groups what they wanted."
        ],
        miss: [
          ["They watched people.", "Too vague: it doesn’t say what was observed or why. Add the counting of players at the courts."],
          ["They used secondary-source research.", "Rally Point gathered its own new data, so this is primary research."],
          ["They surveyed thousands of players.", "No survey of thousands is described; the focus groups had 20 people in total."]
        ]},
      {id: "B", verb: "Describe", prompt: "Describe a finding revealed by the research.",
        need: "State one specific, accurate finding from Figure 1 or Figure 2.",
        check: ["My finding comes from the observation or focus groups.", "I used specific numbers or times.", "My numbers are accurate."],
        earn: [
          "Players 55 and older dominate the morning: from 9 to 11 a.m., about 46 older players are on the courts each hour, compared with 8 younger players.",
          "Players under 55 come mostly in the evening, peaking at about 36 per hour from 5 to 7 p.m.",
          "17 of the 20 focus-group participants want to play when it rains or is too hot outside.",
          "12 of the 20 participants said they would pay up to $10 per visit to reserve a court.",
          "The public courts are least busy from 1 to 3 p.m., with about 18 players per hour."
        ],
        miss: [
          ["Pickleball is popular.", "The scenario says this, but it is not a specific finding from Rally Point’s research."],
          ["Most players are young.", "Inaccurate: older players outnumber younger ones in the morning, and younger players lead only in the late afternoon and evening."],
          ["20 people would pay $10.", "Inaccurate: 12 of the 20 participants said they would pay up to $10."]
        ]},
      {id: "C", verb: "Explain", prompt: "Explain how Rally Point could use a finding from the research to achieve a business goal.",
        need: "Link a finding to an action (hours, pricing, services, promotion) and explain how it helps attract customers or make the center profitable.",
        check: ["I used a specific finding.", "I described an action Rally Point could take.", "I explained how it reaches a goal (attract customers, fill courts, earn revenue or profit)."],
        earn: [
          "Since older players fill the courts in the morning and younger players in the evening, Rally Point could run leagues for players 55 and older from 7 to 11 a.m. and after-work open play from 5 to 9 p.m. Matching its schedule to when each group plays would keep the eight courts busy and attract customers throughout the day.",
          "Because 12 of 20 focus-group participants would pay up to $10 per visit, Rally Point could charge $8 to $10 to reserve a court. That price would attract customers while still bringing in revenue for every court reservation.",
          "17 of 20 participants want to play in bad weather and 14 often wait more than 30 minutes, so Rally Point could advertise “No rainouts. No waiting.” with guaranteed reservations. Offering what free public courts can’t would give Rally Point a competitive advantage and attract paying customers."
        ],
        miss: [
          ["Rally Point should open early.", "An action without a finding or an explanation of how it reaches a goal."],
          ["Rally Point should make the center fun so people come.", "No specific finding from the research and no specific action."],
          ["Older players like mornings.", "This is only a finding. Part C needs an action and how it achieves a goal."]
        ]}
    ],
    sample: [
      "(A) Rally Point used observation, a primary-source research method. For two weeks, its team counted the players at Riverton’s three busiest public courts every hour, recording how real players actually behave in a natural setting instead of asking for their opinions.",
      "(B) The observation found that older and younger players use the courts at different times. From 9 to 11 a.m., about 46 players 55 and older are on the courts each hour, compared with 8 younger players, but from 5 to 7 p.m., about 36 players under 55 come each hour, compared with 9 older players.",
      "(C) Rally Point could use this finding to set its schedule: morning leagues and lessons for players 55 and older, and evening open play for players under 55 who come after work. Because each group already plays at those times, scheduling around them would fill the eight courts for more hours of the day, attracting customers and bringing in more revenue, which helps make the center profitable."
    ]
  }
};
