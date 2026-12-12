// Unit 2 (Marketing) · Practice Set 3
module.exports = {
  set: 3,
  stims: {
    u2s3a: {
      title: "Arcadia Games",
      text: [
        "Arcadia Games is a small studio that has released two successful puzzle games for computers (PCs). Its games are designed for adults who enjoy relaxing, thoughtful puzzles.",
        "Before choosing a platform for its next game, Arcadia’s team reviewed an annual report from a video-game industry association and a government survey of how Americans spend their free time. Figure 1 shows U.S. spending on video games by platform. Figure 2 shows which platform players in each age group play on most often."
      ],
      figs: [
        {type: "sbar", title: "Figure 1. U.S. Video Game Spending, by Platform (billions of dollars)", cats: ["2021", "2022", "2023", "2024", "2025"], series: [
          {name: "Mobile", vals: [22, 24, 26, 28, 30]},
          {name: "Console", vals: [15, 16, 16, 17, 17]},
          {name: "PC", vals: [9, 8, 8, 8, 7]}
        ], fmt: "$b", ylab: "Billions of dollars", xlab: "Year", totals: 1},
        {type: "table", title: "Figure 2. Platform Played Most Often, by Age Group (percent of players)", cols: ["Age group", "Mobile", "Console", "PC"], rows: [
          ["13–17", "38%", "45%", "17%"],
          ["18–34", "41%", "33%", "26%"],
          ["35–54", "63%", "22%", "15%"],
          ["55 and older", "80%", "8%", "12%"]
        ]}
      ]
    },
    u2s3b: {
      title: "FreshFold Meal Kits",
      text: [
        "FreshFold delivers weekly meal kits: boxes of pre-measured ingredients with step-by-step recipes. Customers order through online accounts, and FreshFold’s app records which recipes each customer views, rates, and orders. FreshFold uses this data to recommend recipes and to email personalized discount codes. To learn more about its customers, FreshFold also buys data on their grocery-store purchases from a data broker.",
        "The table shows FreshFold’s marketing data for last quarter."
      ],
      figs: [
        {type: "table", title: "FreshFold Marketing Data, Last Quarter", cols: ["Measure", "Value"], rows: [
          ["Total marketing, advertising, and sales costs", "$450,000"],
          ["New customers acquired", "9,000"],
          ["Average spending per customer per month", "$120"],
          ["Average number of months a customer keeps ordering", "10"]
        ]}
      ]
    },
    u2s3c: {
      title: "Northwind Outfitters",
      text: [
        "Northwind Outfitters, a maker of outdoor clothing, is developing the Ember, a rain jacket with a battery-powered heating panel. The table lists the steps Northwind has completed so far. The next steps are production and launch."
      ],
      figs: [
        {type: "table", title: "Ember Development Timeline", cols: ["Month", "What Northwind did"], rows: [
          ["January", "Designers brainstormed ideas after reviewing customer complaints about cold, wet hiking trips."],
          ["March", "Northwind showed 50 hikers a simple heated vest made from existing parts and asked whether they would preorder a finished jacket."],
          ["June", "Northwind sourced fabric and batteries, built three prototypes, and estimated production and shipping costs."],
          ["September", "Northwind wrote messaging explaining who the Ember is for and how it is better than rival jackets."]
        ]}
      ]
    }
  },
  qs: [
    // ---------- Questions 1–4: Arcadia Games ----------
    {id: "u2s3-01", ek: "2.3.B.3", k: "1.C", d: 1, st: "u2s3a",
      q: "Why did Arcadia most likely begin with secondary-source research instead of running its own nationwide survey?",
      c: [["Existing industry and government data costs less to gather than extensive primary research.", "Businesses usually start by interpreting secondary sources because it is cheaper and faster than gathering large amounts of new data themselves."],
        ["Secondary sources provide in-depth explanations, in their own words, from Arcadia’s own customers.", "Secondary sources come from outside organizations, not from Arcadia’s own customers, and these reports are mostly numbers."],
        ["Secondary-source research lets Arcadia run A/B tests on its own hypotheses.", "A/B testing is primary research, in which a business tests alternatives with real customers itself."],
        ["Federal law requires game studios to review government data before developing a product.", "No such law exists. Using secondary research is a business choice."]]},
    {id: "u2s3-02", ek: "2.3.B.2", k: "1.B", d: 1, st: "u2s3a",
      q: "Which of the following conclusions is supported by Figure 1?",
      c: [["Mobile spending rose every year, while PC spending declined overall.", "Mobile rose each year: $22, $24, $26, $28, $30 billion. PC fell from $9 billion to $7 billion."],
        ["PC games accounted for more than half of all U.S. video game spending in 2025.", "In 2025, PC spending was $7 billion of $54 billion, about 13%."],
        ["Total U.S. spending on video games fell from 2021 to 2025 as players switched platforms.", "Total spending rose from $46 billion to $54 billion."],
        ["Console spending was greater than mobile spending in every year.", "Mobile spending was greater than console spending in every year shown."]]},
    {id: "u2s3-03", ek: "2.3.B.1", k: "2.A", d: 2, st: "u2s3a",
      q: "Based on both figures, which platform offers the strongest market opportunity for Arcadia’s next game?",
      c: [["Mobile, because it is the largest and fastest-growing platform, and most players 35 and older use it", "Mobile spending grew from $22 billion to $30 billion (36%), the most of any platform. And 63% of players ages 35–54 and 80% of those 55 and older play mostly on mobile, which fits Arcadia’s adult puzzle fans."],
        ["Console, because players ages 13–17 choose consoles more than any other platform, at 45%", "That fact is true, but teens are not Arcadia’s target customers. Its games are designed for adults."],
        ["PC, because Arcadia already makes PC games and spending on PC games is growing the fastest of any platform", "PC spending fell from $9 billion to $7 billion, so it is the only platform shrinking."],
        ["Console, because spending on console games grew by more than spending on mobile games from 2021 to 2025", "Console spending grew by $2 billion; mobile grew by $8 billion."]]},
    {id: "u2s3-04", ek: "2.1.B.4", k: "1.C", d: 2, st: "u2s3a",
      q: "Arcadia decides to design its next game for mobile players ages 35 and older. Which of the following best explains why focusing on this target segment could benefit Arcadia?",
      c: [["Designing for one well-defined group is usually more effective and less costly than appealing to everyone.", "Identifying target customers helps a business design products, pricing, and advertising that appeal to them. This is typically more effective and cheaper than appealing to a wide audience."],
        ["Age is a psychographic characteristic, so it directly reveals each player’s interests, values, and favorite types of games.", "Age is a demographic characteristic. Interests and values are psychographic."],
        ["Targeting one segment guarantees that every player in that segment will buy the game.", "Targeting improves the odds of a sale but guarantees nothing."],
        ["Choosing a target segment means Arcadia no longer needs to build relationships with customers.", "Businesses still build relationships with target customers through service, rewards, and feedback."]]},

    // ---------- Questions 5–8 ----------
    {id: "u2s3-05", ek: "2.2.C.2", k: "1.A", d: 1, st: null, pf: 1,
      q: "A website shows the message “Only 2 left in stock. Order soon!” next to a pair of headphones. Which principle of influence does this message use?",
      c: [["Scarcity", "The scarcity principle says the rarer something seems, the more people want it. “Only 2 left” creates a sense of urgency."],
        ["Consensus", "Consensus suggests most people like a product, such as through reviews. This message is about limited supply."],
        ["Consistency", "Consistency appeals to a person’s self-image, such as “You’re a serious music fan.” This message does not."],
        ["Liking", "Liking uses people the audience relates to. No person appears in this message."]]},
    {id: "u2s3-06", ek: "2.2.A.4", k: "1.C", d: 1, st: null, pf: 1,
      q: "Ana will not buy clothing from fashion brands that she believes harm the environment, even when their clothes cost less than other brands’ clothes. Which factor most directly shapes this buying decision?",
      c: [["A psychological factor: her values and beliefs", "Values and beliefs are psychological factors that shape attitudes toward products and willingness to buy. Concern about environmental impact is a common example."],
        ["A situational factor: store lighting and organization", "Situational factors are temporary conditions such as store design or timing. Ana’s choice holds no matter where she shops."],
        ["A personal factor: her age and occupation", "Personal factors such as age and income affect what someone needs and can afford. Ana passes up cheaper clothes, so cost is not driving her choice."],
        ["A technological factor: new ways to shop online", "Technology changes how people shop, but Ana’s choice comes from her beliefs about the environment."]]},
    {id: "u2s3-07", ek: "2.2.B.3", k: "3.A", d: 1, st: null,
      q: "Which of the following best explains how the spread of smartphones in the 2010s changed consumers’ purchasing patterns?",
      c: [["Consumers could compare prices and buy anytime, anywhere, changing when and how often they shopped.", "Technology and innovation make new products and ways of shopping available. Smartphones let consumers shop and find information anywhere, which changed the timing and frequency of purchases."],
        ["Consumers stopped buying products online, because smartphone screens were too small to show product details clearly.", "Online shopping grew sharply as smartphones spread."],
        ["New laws required consumers to buy electronics only in physical stores.", "No such laws were passed. The change came from technology, not regulation."],
        ["Consumers’ incomes fell, so they bought fewer products of every kind.", "Smartphones did not lower incomes. They changed how people shop."]]},
    {id: "u2s3-08", ek: "2.3.C.5", k: "3.C", d: 1, st: null,
      q: "A wedding-planning company wants to understand, in depth, why engaged couples feel stressed when choosing a venue, and it wants to ask follow-up questions. Which research method is most appropriate?",
      c: [["One-on-one interviews with recently engaged couples", "Interviews and focus groups give in-depth, qualitative data from a small number of people and allow follow-up questions that draw out detailed explanations."],
        ["A survey asking 5,000 people to rate their stress from 1 to 10", "A survey gives numbers from many people but no chance to ask follow-up questions about why."],
        ["An A/B test comparing two versions of the company’s website", "An A/B test measures which of two alternatives customers prefer. It does not explain why couples feel stressed."],
        ["Secondary-source research on the total number of U.S. weddings", "Counting weddings does not explain how couples feel about choosing a venue."]]},

    // ---------- Questions 9–12: FreshFold ----------
    {id: "u2s3-09", ek: "2.1.C.3", k: "1.B", d: 2, st: "u2s3b", fix: 1, a: 1,
      q: "Based on the table, what were FreshFold’s customer acquisition cost and the estimated lifetime value of a typical customer?",
      c: [["Customer acquisition cost of $50; lifetime value of $120", "The acquisition cost is right, but $120 is one month of spending. Lifetime value covers all 10 months: $120 × 10 = $1,200."],
        ["Customer acquisition cost of $50; lifetime value of $1,200", "Acquisition cost = $450,000 ÷ 9,000 new customers = $50. Lifetime value = $120 per month × 10 months = $1,200."],
        ["Customer acquisition cost of $120; lifetime value of $1,200", "$120 is monthly spending per customer, not the cost of acquiring a customer. Acquisition cost is $450,000 ÷ 9,000 = $50."],
        ["Customer acquisition cost of $500; lifetime value of $12,000", "Both are ten times too high: $450,000 ÷ 9,000 = $50, and $120 × 10 = $1,200."]]},
    {id: "u2s3-10", ek: "2.1.D.3", k: "3.A", d: 2, st: "u2s3b",
      q: "Which of the following best describes a risk to FreshFold of buying its customers’ grocery-purchase data from a data broker?",
      c: [["Customers who learn their data was bought could leave, hurting FreshFold’s reputation.", "Businesses that collect and use customer data must weigh its benefits against risks such as losing customers, violating core values, and harming their reputation."],
        ["Buying customer data from other businesses is illegal in every U.S. state, so FreshFold could be fined.", "Businesses do buy customer data from other businesses. The risk is to trust and reputation."],
        ["Purchased data cannot be used to segment customers or to personalize offers.", "Purchased data is often used for segmentation. That is part of why businesses buy it."],
        ["Purchased data will raise FreshFold’s per-unit cost above its price.", "Buying data is a marketing expense. Nothing suggests it would push per-unit cost above the price of a meal kit."]]},
    {id: "u2s3-11", ek: "2.2.A.2", k: "3.C", d: 1, st: "u2s3b", pf: 1,
      q: "A college student is deciding whether to subscribe to FreshFold for $120 a month. Which approach best reflects a rational decision-making process?",
      c: [["Comparing FreshFold’s cost and convenience with buying groceries and cooking from scratch", "A rational process systematically evaluates alternatives against clear criteria. It takes time, but it helps the student pick the option that best fits her needs and budget."],
        ["Subscribing right away, because the personalized discount code in her email expires at midnight tonight", "A deadline pushes a fast decision (scarcity) instead of a careful comparison."],
        ["Subscribing, because several of her friends already use FreshFold and say they like it", "Following friends is a social influence, not a systematic comparison of alternatives."],
        ["Choosing FreshFold, because its ads feature college students who look and talk like her", "Relating to people in ads is the liking principle, a sales tactic rather than a rational evaluation."]]},
    {id: "u2s3-12", ek: "2.7.B.3", k: "1.C", d: 1, st: "u2s3b",
      q: "How does FreshFold’s app most clearly change its interactions with customers compared with traditional marketing tools such as TV ads?",
      c: [["It collects data on how each customer responds, so FreshFold can personalize offers.", "Digital tools gather big data about how customers respond and what makes them buy. TV ads cannot track individual viewers."],
        ["It sends the same message to every customer at the same time, just as a national TV ad does.", "FreshFold’s app does the opposite: it personalizes recipes and discount codes for each customer."],
        ["It removes FreshFold’s responsibility to protect customer data.", "Collecting more data increases the responsibility to secure it."],
        ["It raises the cost of reaching each customer, compared with the cost of reaching viewers through TV ads.", "Digital tools usually reach customers with more personalization at a lower cost than traditional tools."]]},

    // ---------- Questions 13–16 ----------
    {id: "u2s3-13", ek: "2.3.A.2", k: "2.B", d: 2, st: null,
      q: "A coffee shop hypothesizes that adding a daily cold-brew special will increase its iced-drink sales on weekday mornings. Which data would best test this hypothesis?",
      c: [["Weekday-morning iced-drink sales for several weeks before and after the special starts", "This is quantitative data on actual behavior (how many drinks were sold), and it compares sales before and after the change the hypothesis is about."],
        ["Customers’ written descriptions of the shop’s atmosphere, music, and seating on weekday mornings", "Descriptions of atmosphere are qualitative and unrelated to iced-drink sales."],
        ["The total number of hot drinks the shop sold last year, broken down by month", "Last year’s hot-drink sales say nothing about whether the new special raises iced-drink sales."],
        ["The baristas’ opinions about which of the shop’s iced and hot drinks taste best", "Staff opinions do not measure how customers respond to the special."]]},
    {id: "u2s3-14", ek: "2.5.A.5", k: "1.B", d: 2, st: null, fix: 1, a: 2,
      q: "A landscaping contractor uses cost-based pricing. Its per-unit cost to install a patio is $8,000, and it wants a per-unit profit equal to 25% of that cost. What price should it charge?",
      c: [["$2,000", "$2,000 is the desired profit (25% of $8,000), not the price. The price must also cover the $8,000 cost."],
        ["$8,025", "This adds $25, not 25%. Twenty-five percent of $8,000 is $2,000."],
        ["$10,000", "Cost-based pricing sets the price to reach a desired per-unit profit: $8,000 + (0.25 × $8,000) = $8,000 + $2,000 = $10,000."],
        ["$10,667", "This makes profit equal to 25% of the price ($10,667 × 0.25 ≈ $2,667), but the contractor wants profit equal to 25% of the cost."]]},
    {id: "u2s3-15", ek: "2.5.C.1", k: "1.A", d: 1, st: null,
      q: "The owners of the only two cement plants in a region secretly agree that both will raise prices by 15%. Why is this illegal in the United States?",
      c: [["It is collusion: competitors agreeing to set prices.", "Colluding with competitors to set an agreed-upon price is illegal in the U.S. and many other countries."],
        ["It is price gouging, because the companies raised prices during a crisis.", "Price gouging means raising prices on goods in high demand because of a crisis. No crisis is described."],
        ["It is price discrimination based on a protected status.", "Price discrimination charges different customer groups different prices. These plants raised prices for everyone."],
        ["It is penetration pricing, which is illegal when large companies use it.", "Penetration pricing is a legal strategy that uses low prices, not price increases."]]},
    {id: "u2s3-16", ek: "2.5.B.3", k: "3.B", d: 2, st: null,
      q: "A company sells two products: a basic phone charger that has many nearly identical rivals, and a patented medical device that has no close substitutes. For which product could the company more likely raise the price without losing much revenue?",
      c: [["The medical device, because buyers respond less to price when there are no close substitutes", "With no close substitutes, demand is more inelastic (less responsive), so a price increase loses fewer sales. Businesses facing inelastic demand have more room to raise prices."],
        ["The phone charger, because its customers respond strongly to price changes and have many rival chargers to choose from", "Strong customer response is elastic demand, which limits a business’s ability to raise prices."],
        ["Both products equally, because pricing power depends only on per-unit cost", "Pricing power depends on competition, differentiation, and how customers respond to price, not just on cost."],
        ["Neither product, because raising a price always reduces revenue", "When demand is inelastic, a price increase can raise revenue."]]},

    // ---------- Questions 17–20: Northwind Outfitters ----------
    {id: "u2s3-17", ek: "2.4.A.3", k: "1.A", d: 1, st: "u2s3c",
      q: "In March, Northwind was in which stage of product development?",
      c: [["Validation, because it tested the idea with a minimum viable product", "The validation stage tests a product idea with potential customers. A simple vest built from existing parts is a minimum viable product (MVP), and asking about preorders measures demand."],
        ["Ideation, because it generated new product ideas through research and brainstorming", "Brainstorming happened in January. In March, Northwind was testing an idea it already had."],
        ["Design, because it sourced materials, built prototypes, and estimated production costs", "Sourcing materials and building prototypes happened in June."],
        ["Launch, because it took orders and distributed the final product", "No final product existed in March. Launch comes after production."]]},
    {id: "u2s3-18", ek: "2.4.A.4", k: "1.C", d: 1, st: "u2s3c",
      q: "During the design stage, Northwind asks hikers to test the three prototypes on rainy trails and fill out feedback forms. What is the main purpose of gathering this feedback?",
      c: [["To learn who will buy the jacket and how they react to its features", "In the design stage, businesses gather feedback on prototypes to understand likely buyers and their reactions to features such as functionality, user experience, size, and quality."],
        ["To calculate the jacket’s final price using cost-based pricing and a desired profit", "Cost-based pricing uses per-unit cost and a desired profit, not hikers’ feedback forms."],
        ["To register a trademark for the Ember name", "Trademarks protect brand names and symbols. Prototype testing is about the product itself."],
        ["To reduce the amount of unsold inventory left over after the jacket launches", "Nothing has been produced yet, so there is no inventory to sell off."]]},
    {id: "u2s3-19", ek: "2.4.B.2", k: "4.B", d: 1, st: "u2s3c",
      q: "Northwind wants the Ember’s brand identity to reflect its value proposition: “warmth that keeps you going when the weather turns.” Which branding choice best fits this goal?",
      c: [["A logo of a glowing ember inside a raindrop, with the tagline “Stay warm. Keep going.”", "A brand identity should reflect the product’s value proposition so it appeals to target customers. Warmth inside rain plus “keep going” matches the promise."],
        ["A plain product code, NW-2027, so the jacket can be sold as a generic product", "A plain code builds no identity and doesn’t express the value proposition."],
        ["A cartoon ice-cube mascot with the tagline “Chill out.”", "An ice cube and “Chill out” suggest cold, the opposite of the Ember’s promise of warmth."],
        ["A copy of a rival’s well-known logo, so that customers recognize the jacket right away in stores", "Copying a rival’s logo would not distinguish the Ember and could violate the rival’s trademark."]]},
    {id: "u2s3-20", ek: "2.5.A.3", k: "3.D", d: 2, st: "u2s3c",
      q: "The Ember’s estimated per-unit cost is $140. Rival heated jackets sell for $180 to $220, and hikers who tested the Ember said its waterproof heating panel was unlike anything they had seen. Which pricing decision would best help Northwind earn a strong per-unit profit?",
      c: [["Value-based pricing at about $250, because customers see the jacket as uniquely valuable", "Businesses with highly differentiated or uniquely valuable products can set prices on perceived value. At $250, Northwind earns $110 per jacket."],
        ["Penetration pricing at $120, because selling below per-unit cost guarantees a long-term profit", "Selling at $120 loses $20 on every jacket, and a low starting price guarantees nothing."],
        ["Competitive pricing at $180 to match the cheapest rival, because the Ember lacks distinguishing features", "Testers called the Ember unlike anything they had seen, so it does have distinguishing features."],
        ["A price of $250 that Northwind agrees on with rival jacket makers so all charge the same", "Agreeing with competitors on prices is collusion, which is illegal in the U.S."]]},

    // ---------- Questions 21–24 ----------
    {id: "u2s3-21", ek: "2.6.A.3", k: "1.A", d: 1, st: null,
      q: "A company that makes industrial floor-cleaning machines sells them to hospitals and factories through a distributor that specializes in commercial equipment. This is an example of",
      c: [["a business-to-business (B2B) indirect channel", "The machines are business products sold to organizations (B2B), and the distributor is an intermediary (indirect). Industrial distributors are a typical B2B channel."],
        ["a business-to-consumer (B2C) direct channel", "The buyers are hospitals and factories, not consumers, and a distributor stands between the maker and the buyers."],
        ["a business-to-consumer (B2C) indirect channel", "The channel is indirect, but the buyers are businesses, so it is B2B."],
        ["a business-to-business (B2B) direct channel", "It is B2B, but the distributor makes it indirect. A direct channel has no intermediaries."]]},
    {id: "u2s3-22", ek: "2.6.B.2", k: "3.D", d: 2, st: null,
      q: "A cosmetics startup with a small budget wants full control over how its products are priced and presented, and it knows most of its target customers shop on social media. Which channel decision best fits these priorities?",
      c: [["Selling directly through its own website and social media shop", "Direct channels give a business more control over pricing and the customer experience. Selling online is also affordable and reaches customers where they already shop."],
        ["Selling through a national drugstore chain that sets its own retail prices", "An indirect channel like a drugstore chain reduces the startup’s control over price and presentation."],
        ["Selling through a wholesaler that supplies thousands of beauty stores", "A wholesaler is an intermediary, which means less control over pricing and the customer experience."],
        ["Opening 50 company-owned stores in shopping malls", "Company-owned stores are direct, but 50 of them would be far too costly for a small budget."]]},
    {id: "u2s3-23", ek: "2.7.A.5", k: "4.B", d: 1, st: null,
      q: "A salesperson has 30 seconds to pitch a new energy-efficient refrigerator to a family that has just said its electric bills are too high. Which pitch best conveys the product’s value proposition to this customer?",
      c: [["“This model uses 40% less electricity than most older fridges, so it can cut your monthly bill.”", "A sales pitch conveys the value proposition: it ties the product to the customer’s problem (high bills) and shows how the product solves it better than the alternatives."],
        ["“This model comes in stainless steel, has a built-in ice maker, and has a door that opens from either side.”", "These are features, but none of them addresses the family’s problem with high electric bills."],
        ["“This brand has been in business for more than 80 years, and families all over the country trust it.”", "Company history does not show how the product meets the family’s need."],
        ["“Buy today: only three are left at this price!”", "This is a scarcity tactic, not a statement of the product’s value to this family."]]},
    {id: "u2s3-24", ek: "2.7.A.1", k: "3.D", d: 2, st: null,
      q: "A bike-repair shop is planning a spring marketing campaign. Its goals are to remind past customers to get tune-ups and to bring them in during the first two weeks of April, when business is usually slow. Which approach best fits these goals?",
      c: [["Email past customers a tune-up reminder with an early-April discount", "A marketing campaign coordinates promotional tools to meet goals. Direct marketing reaches past customers with a targeted message, and a time-limited discount (sales promotion) brings them in when business is slow."],
        ["Buy a downtown billboard that shows the shop’s logo and phone number all year long", "A year-round billboard does not reach past customers specifically or bring them in during early April."],
        ["Issue a press release to local news outlets about the shop’s 20th anniversary", "Public relations builds a favorable image. It does not remind past customers or fill the slow weeks."],
        ["Hire a salesperson to visit new businesses across the city", "Visiting new businesses does not remind past customers about tune-ups."]]}
  ],
  frq: {
    id: "frq-u2-3",
    title: "Wildroot Tea tests two sign-up offers",
    method: "A/B test (experiment)",
    scenario: [
      "Wildroot Tea sells loose-leaf tea online through a monthly subscription box that costs $27. Its goals for the coming year are to grow its number of subscribers and to keep subscribers for many months.",
      "To decide which sign-up offer to feature on its website, Wildroot ran a six-week test. Each visitor to its subscription page was randomly shown one of two versions. Version A offered 20% off each of the first three boxes. Version B offered a free tea infuser, which normally sells for $15, with the first box. Wildroot tracked how many visitors to each version subscribed and how many of those subscribers were still subscribed three months later. Figure 1 shows the weekly sign-up rate for each version. Figure 2 shows the results after three months."
    ],
    figs: [
      {type: "line", title: "Figure 1. Weekly Sign-Up Rate, by Version (percent of visitors who subscribed)", cats: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6"], series: [{name: "Version A: 20% off first three boxes", vals: [4.0, 4.2, 4.1, 4.4, 4.3, 4.5]}, {name: "Version B: free tea infuser", vals: [3.2, 3.4, 3.3, 3.5, 3.4, 3.6]}], fmt: "%1", ylab: "Percent of visitors", xlab: "Week", ymin: 0, ymax: 5},
      {type: "table", title: "Figure 2. Results Three Months After the Test", cols: ["", "Version A: 20% off first three boxes", "Version B: free tea infuser"], rows: [
        ["Visitors shown the version", "12,000", "12,000"],
        ["New subscribers", "510", "408"],
        ["Still subscribed after three months", "255 (50%)", "306 (75%)"],
        ["Cost of the offer to Wildroot per new subscriber", "$16.20", "$9.00"]
      ]}
    ],
    biz: "Wildroot Tea",
    goalHint: "The scenario names two goals: grow the number of subscribers and keep subscribers for many months.",
    parts: [
      {id: "A", verb: "Describe", prompt: "Describe a market research method Wildroot Tea employed to gather the information represented in the scenario.",
        need: "Name the method and describe it. Here that is an A/B test: an experiment that randomly shows real customers one of two alternatives and measures how they respond.",
        check: ["I named the method (an A/B test, a type of experiment).", "I described what it involves: two versions, randomly assigned, real customer responses measured.", "I tied it to the scenario: the two sign-up offers on Wildroot’s website."],
        earn: [
          "Wildroot ran an A/B test: it randomly showed website visitors one of two sign-up offers and measured how many subscribed and how many stayed.",
          "Wildroot used an experiment, comparing real customers’ responses to two workable alternatives (20% off versus a free infuser).",
          "Wildroot conducted primary-source research by testing two versions of its subscription page with real visitors and tracking sign-ups and three-month retention."
        ],
        miss: [
          ["Wildroot did a survey of its customers.", "No survey is described. Wildroot measured what visitors did, not what they said."],
          ["Wildroot looked at the data.", "Too vague: it does not describe how the data was gathered."],
          ["Wildroot used a line graph and a table.", "Those display the results. They are not the research method."]
        ]},
      {id: "B", verb: "Describe", prompt: "Describe a finding revealed by the research.",
        need: "State one specific, accurate finding with numbers from Figure 1 or Figure 2.",
        check: ["My finding comes from the test results.", "I used specific numbers and named the version.", "My numbers are accurate."],
        earn: [
          "Version A had a higher sign-up rate than Version B every week, about 4.0–4.5% compared with 3.2–3.6%.",
          "Version A brought in more new subscribers (510) than Version B (408).",
          "After three months, 75% of Version B subscribers were still subscribed, compared with only 50% of Version A subscribers.",
          "Even though Version B attracted fewer subscribers, more of them remained after three months: 306 versus 255.",
          "Version B cost Wildroot $9.00 per new subscriber, compared with $16.20 for Version A."
        ],
        miss: [
          ["Version A was better.", "Not specific: better at what, and by how much?"],
          ["Version B had a higher sign-up rate.", "Inaccurate: Version A had the higher sign-up rate every week."],
          ["People like tea.", "Not a finding from this research."]
        ]},
      {id: "C", verb: "Explain", prompt: "Explain how Wildroot Tea could use a finding from the research to achieve a business goal.",
        need: "Link a finding to a decision or action and explain how it helps reach a goal, such as keeping subscribers, growing subscribers, or lowering acquisition cost.",
        check: ["I used a specific finding.", "I described what Wildroot should do (which offer to use, or how to combine them).", "I explained how the action helps reach a goal."],
        earn: [
          "Wildroot should feature Version B. Although it brought in fewer subscribers, 75% stayed for three months compared with 50% for Version A, leaving 306 subscribers instead of 255. Using the free infuser would help Wildroot reach its goal of keeping subscribers for many months.",
          "Version B cost $9.00 per new subscriber instead of $16.20 and kept more subscribers, so choosing it would lower Wildroot’s acquisition cost while raising each customer’s lifetime value, making the business more profitable.",
          "Version A attracted 102 more subscribers, so Wildroot could use the 20% discount in ads aimed at new visitors to grow its number of subscribers, then add a free gift in the third month to keep them subscribed longer."
        ],
        miss: [
          ["Wildroot should choose the best offer.", "No specific finding and no explanation of how the choice reaches a goal."],
          ["Wildroot should use Version A because 510 is bigger.", "It cites a number but never explains how the choice reaches a goal, and it ignores that Version A kept fewer subscribers."],
          ["75% of Version B subscribers stayed.", "This is only a finding. Part C needs an action and how it achieves a goal."]
        ]}
    ],
    sample: [
      "(A) Wildroot ran an A/B test, a kind of experiment. It randomly showed each visitor to its subscription page one of two versions, either 20% off the first three boxes or a free tea infuser, and then measured how real customers responded: how many signed up and how many were still subscribed three months later.",
      "(B) Version A had the higher weekly sign-up rate (about 4.0% to 4.5%, compared with 3.2% to 3.6%), but Version B kept its subscribers much better: 75% were still subscribed after three months, compared with 50% for Version A.",
      "(C) Wildroot should feature Version B on its website. Even though Version A brought in 102 more subscribers, so many of them canceled that Version B left Wildroot with more subscribers after three months (306 versus 255), and Version B cost only $9.00 per new subscriber instead of $16.20. Choosing Version B would help Wildroot reach its goal of keeping subscribers for many months, which raises the lifetime value of each customer."
    ]
  }
};
