// Unit 2 (Marketing) · Practice Set 2
module.exports = {
  set: 2,
  stims: {
    u2s2a: {
      title: "Boba Bloom",
      text: [
        "Boba Bloom runs 12 bubble tea shops. To build stronger customer relationships, it launched a mobile app with a rewards program. Before choosing a permanent sign-up offer, Boba Bloom ran a one-month test. Half of the new app users, chosen at random, were shown Offer A: a free drink for joining the rewards program. The other half were shown Offer B: double reward points for their first month. The results are shown in the table."
      ],
      figs: [
        {type: "table", title: "Results of Boba Bloom’s One-Month Sign-Up Offer Test", cols: ["", "Offer A: free drink for joining", "Offer B: double points for the first month"], rows: [
          ["App users shown the offer", "5,000", "5,000"],
          ["Users who joined the rewards program", "1,500", "900"],
          ["Marketing cost of the offer", "$6,000", "$2,700"],
          ["Average visits per member in the next two months", "3", "6"]
        ]}
      ]
    },
    u2s2b: {
      title: "Voltway Scooters",
      text: [
        "Voltway introduced its first electric kick scooter, the Volt One, in 2017 and an upgraded model, the Volt Pro, in 2022. Beginning in 2020, dozens of rival brands entered the electric-scooter market, many of them selling scooters with features similar to the Volt One’s. The figure shows Voltway’s annual sales of each model."
      ],
      figs: [
        {type: "line", title: "Figure 1. Voltway Scooters Sold per Year, by Model (thousands)", cats: ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], series: [
          {name: "Volt One", vals: [2, 5, 12, 24, 31, 32, 31, 24, 14]},
          {name: "Volt Pro", vals: [null, null, null, null, null, 3, 8, 17, 30]}
        ], fmt: "n", ylab: "Scooters sold (thousands)", xlab: "Year"}
      ]
    },
    u2s2c: {
      title: "Crunchwell Snacks",
      text: [
        "Crunchwell Snacks makes kettle-cooked potato chips that are sold in supermarkets. Crunchwell’s marketing team hypothesized that shoppers are more likely to buy its chips when the bags are displayed somewhere other than the regular chip aisle.",
        "For four weeks, researchers stationed in four supermarkets counted how many shoppers passed each spot where Crunchwell chips were displayed and how many bags those shoppers bought there. The researchers did not talk to shoppers. The results are shown in the figure.",
        "A sign on each end-of-aisle display read “Crunchwell Chips: 2 for $5!” The regular price of one bag was $2.29."
      ],
      figs: [
        {type: "bar", title: "Figure 1. Bags of Crunchwell Chips Bought per 1,000 Shoppers Passing Each Display Location", cats: ["Regular aisle shelf", "End-of-aisle display", "Checkout-lane rack"], series: [{name: "Bags bought per 1,000 shoppers", vals: [12, 31, 22]}], fmt: "n", ylab: "Bags per 1,000 shoppers", xlab: "Display location"}
      ]
    }
  },
  qs: [
    // ---------- Questions 1–4: Boba Bloom ----------
    {id: "u2s2-01", ek: "2.3.C.7", k: "1.A", d: 1, st: "u2s2a",
      q: "Which market research method did Boba Bloom use to compare the two offers?",
      c: [["A/B testing, because it measured real customers’ responses to two workable alternatives", "Boba Bloom randomly showed new users one of two offers and measured what they actually did. That is an A/B test, a type of experiment run in a real-world setting."],
        ["A focus group, because it gathered in-depth opinions from a small group of customers", "A focus group is a small discussion that produces qualitative opinions. Boba Bloom measured the actions of 10,000 users."],
        ["Secondary-source research, because it used data published by outside sources", "All of the data came from Boba Bloom’s own app users, so this is primary research, not secondary."],
        ["Observation, because researchers watched customers in a natural setting without changing anything", "An observation records behavior without changing conditions. Boba Bloom deliberately gave different users different offers."]]},
    {id: "u2s2-02", ek: "2.1.C.2", k: "1.B", d: 2, st: "u2s2a", fix: 1, a: 2,
      q: "Based on the table, what was the marketing cost of Offer B for each user who joined the rewards program?",
      c: [["$0.54", "This divides Offer B’s $2,700 by all 5,000 users who were shown the offer. Cost per member should be divided by the 900 users who joined."],
        ["$1.20", "This divides Offer A’s $6,000 by 5,000 users shown, which mixes up the offers and uses the wrong group."],
        ["$3.00", "$2,700 ÷ 900 members = $3.00 per member. This works like customer acquisition cost: costs divided by customers gained."],
        ["$4.00", "$4.00 is Offer A’s cost per member ($6,000 ÷ 1,500), not Offer B’s."]]},
    {id: "u2s2-03", ek: "2.1.C.3", k: "3.C", d: 2, st: "u2s2a",
      q: "Boba Bloom wants to choose the offer that best increases each member’s lifetime value. Using this goal as the decision criterion, which offer should it choose?",
      c: [["Offer B, because its members visited twice as often, suggesting more repeat purchases over time", "Lifetime value is how much one customer is expected to spend over time. Offer B members averaged 6 visits versus 3, so each is likely to spend more. B even produced more total visits: 900 × 6 = 5,400 versus 1,500 × 3 = 4,500."],
        ["Offer A, because it attracted more members, and lifetime value depends only on the number of customers", "Lifetime value is measured per customer, not by how many customers join."],
        ["Offer A, because it cost more, and higher marketing spending always raises lifetime value", "Spending more on marketing does not raise the amount each customer spends. Offer A members actually visited less often."],
        ["Offer B, because it cost less in total, and lifetime value is revenue minus marketing costs", "Offer B is the better choice, but this is the wrong reason. Lifetime value is the estimated total a customer spends over time, not revenue minus marketing costs."]]},
    {id: "u2s2-04", ek: "2.2.C.8", k: "1.A", d: 1, st: "u2s2a",
      q: "Boba Bloom also invites rewards members to join a members-only online group where they vote on, and help create, the next seasonal flavor. Which of Cialdini’s principles of influence does this tactic use?",
      c: [["Unity", "The unity principle says people are more easily influenced by a group they feel part of. A members-only group that helps create products builds that sense of belonging."],
        ["Consensus", "Consensus means following what most people do, often shown through positive reviews. Here members are invited into an exclusive group, not shown what others think."],
        ["Liking", "Liking means being influenced by people we like or relate to, such as relatable spokespeople. The tactic here is group membership and co-creation."],
        ["Consistency", "Consistency appeals to a person’s self-image. This tactic makes members feel part of the Boba Bloom community instead."]]},

    // ---------- Questions 5–8 ----------
    {id: "u2s2-05", ek: "2.1.D.2", k: "1.C", d: 1, st: null, pf: 1,
      q: "An online store keeps its customers’ credit card numbers and home addresses in a database that is not properly secured, and hackers break into it. Which of the following is the most likely harm to the store’s customers?",
      c: [["Criminals could use the stolen information to commit fraud or identity theft.", "Customer data that is not properly secured can leave consumers exposed to data breaches, fraud, and identity theft."],
        ["Customers will be charged higher prices in the future because of price discrimination.", "Price discrimination is about charging different groups different prices. It is not a result of a data breach."],
        ["Customers’ purchasing patterns will become more habitual.", "A breach exposes information. It does not change how often or how routinely people shop."],
        ["Customers will receive more personalized service from the store.", "Personalized service comes from a business using data responsibly, not from criminals stealing it."]]},
    {id: "u2s2-06", ek: "2.2.C.3", k: "1.A", d: 1, st: null, pf: 1,
      q: "A toothpaste ad features a dentist in a white coat who explains why she recommends the brand to her patients. Which principle of influence does the ad use?",
      c: [["Authority", "People tend to follow authority figures. Using an expert spokesperson, such as a dentist, applies the authority principle."],
        ["Liking", "Liking uses people the audience relates to, such as someone who looks like them. The dentist is featured for her expertise."],
        ["Consensus", "Consensus shows that most people like a product, such as through ratings and reviews. The ad relies on one expert."],
        ["Reciprocity", "Reciprocity gives something of value, such as a free sample, so people feel they owe something back. Nothing is given away."]]},
    {id: "u2s2-07", ek: "2.3.D.6", k: "4.A", d: 1, st: null,
      q: "A bakery owner wants to show her business partners what percentage of the city’s bakery sales last year went to her bakery and to each of its four rivals. Which data visualization is most appropriate?",
      c: [["A pie chart", "Pie charts show part-to-whole relationships, such as each business’s share of a market. Here the whole is the city’s total bakery sales."],
        ["A line graph", "Line graphs show trends over time. The owner wants to show one year’s shares."],
        ["A stacked bar chart of the bakery’s bread, cake, and pastry sales each year", "That chart would show the bakery’s own product lines over time. It would not show the share held by each rival."],
        ["A table of customers’ comments about each bakery", "Comments are qualitative data and do not show percentages of sales."]]},
    {id: "u2s2-08", ek: "2.3.C.8", k: "2.B", d: 2, st: null,
      q: "To test the hypothesis that U.S. high school students would pay $5 a month for a premium homework-help app, a company surveyed the 40 students in one school’s honors calculus class. Which of the following best explains why the results may be skewed?",
      c: [["The sample is small and unrepresentative: one honors class may differ from typical U.S. high school students.", "To avoid skewed data, a sample should be large enough and populated to reflect the population being studied. Forty students from one advanced class at one school are neither."],
        ["Surveys cannot be used to test hypotheses about customers, so the company should have used secondary research instead.", "Surveys are a common way to test hypotheses when a business needs quantitative data from many people."],
        ["The survey collected quantitative data, which is always less reliable than qualitative data.", "Neither kind of data is always more reliable. The problem here is who was surveyed."],
        ["Students who take the same class are likely to give answers that are too neutral to show any clear preference.", "Nothing suggests the answers are too neutral. The issue is that the sample doesn’t match the population."]]},

    // ---------- Questions 9–12: Voltway ----------
    {id: "u2s2-09", ek: "2.4.C.6", k: "1.B", d: 1, st: "u2s2b",
      q: "Based on the figure, which of the following best describes the two models’ stages of the product life cycle in 2025?",
      c: [["The Volt One was in the decline stage, and the Volt Pro was in the growth stage.", "Volt One sales fell from 32,000 in 2022 to 14,000 in 2025 (decline). Volt Pro sales rose faster every year, from 3,000 to 30,000 (growth)."],
        ["Both models were in the maturity stage.", "In maturity, sales level off. Here one model’s sales were falling and the other’s were climbing quickly."],
        ["The Volt One was in the maturity stage, and the Volt Pro was in the introduction stage.", "The Volt One had flat sales in 2021–2023, but by 2025 its sales were falling. The Volt Pro was well past its introduction in 2022."],
        ["The Volt One was in the growth stage, and the Volt Pro was in the decline stage.", "This reverses the models. Volt One sales were falling, and Volt Pro sales were rising."]]},
    {id: "u2s2-10", ek: "2.4.C.5", k: "3.B", d: 2, st: "u2s2b",
      q: "From 2021 through 2023, Volt One sales were nearly flat while rival brands crowded the market. Which marketing strategy would have been most appropriate for the Volt One during that period?",
      c: [["Building loyalty through differentiation and innovation to keep its market share", "Flat sales in a saturated market signal maturity. Marketing then focuses on keeping market share with loyalty, differentiation, lower prices, and innovation."],
        ["Raising initial brand awareness, because few customers knew that the product existed", "Raising first awareness fits the introduction stage. By 2021 the Volt One had sold tens of thousands of units a year."],
        ["Discontinuing the product immediately, because sales volume was falling", "Sales were flat in 2021–2023, not falling yet. Discontinuing is a decline-stage option."],
        ["Stopping all advertising, because a mature product no longer faces any real competition", "A mature market is crowded with competitors. That is exactly why marketing must work to keep customers."]]},
    {id: "u2s2-11", ek: "2.5.B.1", k: "3.A", d: 2, st: "u2s2b",
      q: "Which of the following best explains why Voltway most likely lost pricing power for the Volt One after 2020?",
      c: [["Many rivals began selling similar scooters, so customers could switch if Voltway raised its price.", "Businesses in highly competitive markets with little product differentiation have little pricing power: a price increase risks losing market share."],
        ["Voltway’s per-unit cost fell below its price, so each scooter it sold became less profitable.", "A cost below the price means each sale is profitable. It does not reduce pricing power."],
        ["Price-gouging laws prevented Voltway from ever changing the prices of its scooters after 2020.", "Price-gouging laws apply to raising prices during a crisis. They don’t stop normal price changes."],
        ["Customers became less responsive to price changes as more and more scooters became available in stores.", "More similar choices make customers more responsive to price, not less."]]},
    {id: "u2s2-12", ek: "2.7.A.8", k: "1.A", d: 1, st: "u2s2b",
      q: "When it launched the Volt Pro, Voltway lent free scooters to technology journalists to review and issued a press release announcing that the scooter’s frame is made from recycled aluminum. These actions are examples of which promotional tool?",
      c: [["Public relations, used mainly to build a favorable public image rather than to make a specific sale", "Press releases and media coverage are public relations tools. Their main purpose is a positive public image."],
        ["Personal selling, used mainly to give individual customers detailed, one-on-one product demonstrations", "Personal selling is one-on-one contact with potential buyers. Journalists are not buyers."],
        ["Sales promotion, used mainly to clear out unsold inventory quickly with discounts and coupons", "Sales promotions are discounts and coupons. Lending scooters to reviewers is not a discount."],
        ["Direct marketing, used mainly to send brochures to a targeted list of potential customers", "Direct marketing reaches potential customers with materials such as flyers. Voltway is working through the media instead."]]},

    // ---------- Questions 13–16 ----------
    {id: "u2s2-13", ek: "2.3.B.2", k: "3.C", d: 2, st: null,
      q: "A startup wants a quick, low-cost estimate of how many U.S. households own a dog before deciding whether to develop a dog-walking app. Which research approach is most appropriate?",
      c: [["Secondary-source research using published data on pet ownership", "Secondary sources often report market size, in dollars and in customers. They are faster and cheaper than gathering new data nationwide."],
        ["A focus group in which eight local dog owners discuss their walking routines", "A focus group gives in-depth opinions from a few people. It cannot estimate a national number."],
        ["An A/B test of two versions of the app’s home screen with real customers", "The app doesn’t exist yet, and an A/B test compares alternatives. It cannot measure how many households own dogs."],
        ["Observing dog walkers in a city park for one week", "One park cannot represent every U.S. household, and counting walkers does not count dog owners."]]},
    {id: "u2s2-14", ek: "2.4.A.5", k: "4.B", d: 2, st: null,
      q: "Which of the following is the best example of a value proposition for a reusable silicone food-storage bag?",
      c: [["“For families who pack lunches daily, our dishwasher-safe bags replace hundreds of plastic bags and seal tighter than zipper bags.”", "A value proposition explains who the product serves (families packing lunches), what need it addresses (lunch storage without waste), and how it beats alternatives (replaces plastic, seals tighter)."],
        ["“For busy families who pack lunches every day, our reusable bags come in eight bright colors and three handy sizes.”", "This names the customer but lists only features. It never says what problem the bags solve or why they beat alternatives."],
        ["“We are a family-owned company that has proudly made kitchen products in Ohio since 2019, and every member of our team loves what we do.”", "Company history and pride do not explain who the product serves, what need it meets, or why it is better than alternatives."],
        ["“Thousands of happy customers already love our bags. Buy now, because only 100 are left at this special price!”", "This combines two sales tactics, consensus and scarcity. It does not state the product’s value to a customer."]]},
    {id: "u2s2-15", ek: "2.5.A.3", k: "1.C", d: 1, st: null,
      q: "A guitar maker whose handmade instruments are known for their unique sound charges $6,000 per guitar, far above its per-unit cost and well above the price of factory-made guitars. Which pricing strategy is it most likely using?",
      c: [["Value-based pricing, because customers place a high value on its unique product", "Businesses with highly differentiated or uniquely valuable products often set prices on what customers believe the product is worth."],
        ["Penetration pricing, because it wants to attract price-sensitive customers away from rivals", "Penetration pricing uses a low price. $6,000 is far above rivals’ prices."],
        ["Cost-based pricing, because it adds a fixed profit to its per-unit cost", "The price is set by how much customers value the guitar’s unique sound, not by a fixed markup on cost."],
        ["Competitive pricing, because it matches the prices of factory-made guitars", "Its price is well above factory-made guitars, not matched to them."]]},
    {id: "u2s2-16", ek: "2.5.A.4", k: "3.B", d: 1, st: null,
      q: "A new gas station opens across the street from an established station that sells the same grade of gasoline. Which pricing approach is the new station most likely to use to gain market share?",
      c: [["Competitive pricing at or slightly below the rival’s price, accepting a lower profit per gallon", "When a product lacks differentiation, a business may price at or below rivals to gain market share at the expense of per-unit profit."],
        ["Value-based pricing well above the rival’s price, because its gasoline is highly differentiated", "The gasoline is the same as the rival’s, so customers won’t pay much more for it."],
        ["Agreeing with the rival station to charge the same high price", "Agreeing with a competitor on prices is collusion, which is illegal in the U.S."],
        ["Charging a premium, because new businesses have more pricing power than established ones", "A new station with an identical product has little pricing power, not more."]]},

    // ---------- Questions 17–20: Crunchwell Snacks ----------
    {id: "u2s2-17", ek: "2.3.C.6", k: "2.B", d: 2, st: "u2s2c",
      q: "Why was observation an appropriate method for testing Crunchwell’s hypothesis?",
      c: [["The hypothesis is about real shopping behavior, which observation records in a natural setting.", "Businesses use observations and experiments when they need data on customer behavior, not opinions. Observation happens in a natural environment, such as a real store."],
        ["Observation produces in-depth explanations of why shoppers choose chips through follow-up questions.", "The researchers didn’t talk to shoppers. Follow-up questions are a feature of interviews and focus groups."],
        ["Observation is a type of secondary-source research, so it costs less than gathering new data.", "Observation gathers new, first-hand data, which makes it primary-source research."],
        ["Observation lets researchers control which display each shopper sees, as in a controlled experiment.", "In an observation, researchers don’t control conditions. Controlling conditions is what makes an experiment."]]},
    {id: "u2s2-18", ek: "2.2.A.6", k: "1.B", d: 1, st: "u2s2c",
      q: "Which of the following conclusions is supported by the data in the figure?",
      c: [["Shoppers bought chips at end-of-aisle displays at more than twice the regular shelf’s rate.", "31 bags per 1,000 shoppers is more than twice 12 per 1,000 (2 × 12 = 24). This supports the idea that store organization, a situational influence, affects buying."],
        ["Most of the Crunchwell bags that shoppers bought during the four-week study came from checkout-lane racks.", "The figure shows rates per 1,000 shoppers, not total bags. And the checkout rate (22) is lower than the end-of-aisle rate (31)."],
        ["Checkout-lane racks sold chips at a lower rate than the regular aisle shelf.", "The checkout rate (22) is higher than the regular shelf rate (12)."],
        ["Display location had no effect on how often shoppers bought chips.", "Rates ranged from 12 to 31 bags per 1,000 shoppers, so location clearly mattered."]]},
    {id: "u2s2-19", ek: "2.2.A.1", k: "1.B", d: 2, st: "u2s2c", pf: 1,
      q: "A shopper buys two bags of Crunchwell chips at the end-of-aisle display for the advertised “2 for $5” price instead of buying two bags at the regular price. Which statement is correct?",
      c: [["She pays $0.42 more, showing how the way a price is advertised can lead shoppers to overspend.", "Two bags at the regular price cost 2 × $2.29 = $4.58. The “deal” costs $5.00, which is $0.42 more. How prices are advertised can influence consumers."],
        ["She saves $0.42, because buying several items in one deal always lowers the price of each item.", "The deal raises the price per bag to $2.50, above the regular $2.29. Multi-item deals are not always savings."],
        ["She saves $2.71, the difference between $5.00 and the price of one bag.", "Comparing $5.00 with one bag’s price makes no sense, since she gets two bags. Compare $5.00 with 2 × $2.29 = $4.58."],
        ["She pays the same total, because the sign simply shows the regular price of two bags added together.", "Two bags at the regular price cost $4.58, not $5.00."]]},
    {id: "u2s2-20", ek: "2.6.B.3", k: "3.A", d: 2, st: "u2s2c",
      q: "Crunchwell wants the largest supermarket chain in its region to give it more end-of-aisle displays, but a rival chip maker already pays the chain for most of that space. This situation best illustrates which challenge?",
      c: [["Indirect channels can be hard to access when rivals already dominate retail space.", "Supermarkets are intermediaries in an indirect channel. Their retail space can be difficult to obtain when rivals already control it."],
        ["Direct channels are costly to set up and limited in how many customers they reach.", "That is true of direct channels, but Crunchwell’s problem is with a retailer, which is an indirect channel."],
        ["Certain channels are legally required for products that pose health or safety risks.", "Chips are not a regulated product with a legally required channel."],
        ["Indirect channels give producers too much control over the final price customers pay in stores.", "Indirect channels give producers less control over price, not more."]]},

    // ---------- Questions 21–24 ----------
    {id: "u2s2-21", ek: "2.5.B.2", k: "1.B", d: 2, st: null,
      q: "A movie theater raised its ticket price from $10 to $12. Afterward, weekly ticket sales fell from 5,000 to 3,500. What happened to the theater’s weekly ticket revenue, and what does this suggest?",
      c: [["Revenue fell by $8,000, suggesting customers respond strongly to price and the theater has little pricing power.", "Before: 5,000 × $10 = $50,000. After: 3,500 × $12 = $42,000. When customers respond strongly to a price increase, revenue can fall, a sign of little pricing power."],
        ["Revenue rose by $2 per ticket, which suggests the theater has strong pricing power and should raise prices again.", "$2 is the change in price, not revenue. Total revenue fell because 1,500 fewer tickets were sold."],
        ["Revenue fell by $1,500, which suggests that customers do not respond much to changes in ticket prices.", "1,500 is the drop in tickets sold, not dollars. A 30% drop in tickets shows customers do respond to price."],
        ["Revenue stayed the same, because a higher price always makes up for lower sales.", "Revenue dropped from $50,000 to $42,000. A price increase does not always make up for lost sales."]]},
    {id: "u2s2-22", ek: "2.6.A.5", k: "1.A", d: 1, st: null,
      q: "Why can’t a drug company sell a prescription medication directly to consumers through vending machines?",
      c: [["The law requires prescription medicines to be sold through specific channels, such as pharmacies.", "Laws require specific channels for some products, including prescription medicines and products that pose health or safety risks."],
        ["Vending machines are a business-to-business (B2B) channel, so they cannot be used to reach individual consumers.", "Vending machines sell to consumers, so they are a B2C channel. The barrier is legal."],
        ["Direct channels always cost more to set up than indirect channels, so drug companies cannot afford them.", "Direct channels are not always more expensive. The issue is that the law requires a specific channel."],
        ["Prescription medications have too little pricing power.", "Pricing power is unrelated to which channels are legally allowed."]]},
    {id: "u2s2-23", ek: "2.7.A.7", k: "3.B", d: 1, st: null,
      q: "A new dental office wants to tell families who live within three miles about its opening and services. Which promotional tool best fits this goal?",
      c: [["Direct marketing, such as mailing brochures to households in nearby neighborhoods", "Direct marketing uses materials such as flyers and brochures to reach many potential customers with a targeted message, here nearby families."],
        ["A national TV advertising campaign", "National TV reaches millions of people who live nowhere near the office, at a high cost."],
        ["Personal selling, with a dentist giving a detailed one-on-one presentation to every family", "One-on-one presentations to every nearby family would be slow and costly just to announce an opening."],
        ["A sales promotion offering discounts on toothpaste at a grocery store", "A grocery store discount does not tell nearby families about the new office."]]},
    {id: "u2s2-24", ek: "2.7.B.2", k: "1.C", d: 1, st: null,
      q: "Why might a local bakery advertise its new gluten-free bread with targeted social media ads instead of a newspaper ad?",
      c: [["Social media ads can target people likely to want gluten-free food, with more personalization at lower cost.", "Digital marketing tools can reach targeted customer segments with greater personalization and at a lower cost than traditional tools."],
        ["Newspaper ads cannot reach people who need gluten-free products, because those customers no longer read newspapers.", "Anyone can read a newspaper. The advantage of social media is targeting, not access."],
        ["Social media ads guarantee that every viewer will buy the bread.", "No promotional tool guarantees a purchase."],
        ["Social media ads show the same message to everyone in the city at the same time.", "One message to everyone at once describes mass media advertising. Targeted digital ads do the opposite."]]}
  ],
  frq: {
    id: "frq-u2-2",
    title: "Harbor Bowl: breakfast or late night?",
    method: "Survey (primary-source research)",
    scenario: [
      "Harbor Bowl runs six fast-casual restaurants that serve rice and poke bowls near college campuses. The restaurants are open from 11 a.m. to 9 p.m. To increase revenue, Harbor Bowl’s managers are considering one of two changes: adding a breakfast menu from 7 to 11 a.m., or staying open late, until midnight.",
      "Before deciding, the marketing team emailed a survey to 2,000 members of Harbor Bowl’s rewards program, and 800 members responded: 480 ages 18–22, 200 ages 23–30, and 120 ages 31 and older. The survey asked members how often they would visit during each new time period and how much they would expect to spend per visit. Figure 1 shows the percentage of respondents in each age group who said they would visit at least once a week during each new time period. Figure 2 shows the average amount respondents expected to spend per visit."
    ],
    figs: [
      {type: "bar", title: "Figure 1. Respondents Who Would Visit at Least Once a Week, by Age Group", cats: ["Ages 18–22 (480)", "Ages 23–30 (200)", "Ages 31+ (120)"], series: [{name: "Breakfast, 7–11 a.m.", vals: [18, 35, 41]}, {name: "Late night, 9 p.m.–midnight", vals: [52, 30, 9]}], fmt: "%", ylab: "Percent of respondents", xlab: "Age group (number of respondents)"},
      {type: "bar", title: "Figure 2. Average Expected Spending per Visit", cats: ["Breakfast", "Late night"], series: [{name: "Expected spending", vals: [9.5, 13.25]}], fmt: "$", ylab: "Dollars per visit", xlab: "Time period"}
    ],
    biz: "Harbor Bowl",
    goalHint: "The scenario names the goal: increase revenue.",
    parts: [
      {id: "A", verb: "Describe", prompt: "Describe a market research method Harbor Bowl’s marketing team employed to gather the information represented in the scenario.",
        need: "Name the method and say what it involves. Here that is a survey: primary-source research that collects quantitative answers from many people.",
        check: ["I named the method (a survey).", "I described it, such as emailing questions to rewards members and collecting their answers.", "Bonus clarity: it is primary-source research that produces quantitative data from a large group."],
        earn: [
          "The marketing team conducted a survey, emailing questions to 2,000 rewards members and collecting answers from 800 of them.",
          "Harbor Bowl used primary-source research: it surveyed its own customers about how often they would visit at breakfast and late at night and how much they would spend.",
          "They emailed a survey to rewards members to collect quantitative data on visits and spending from a large group of customers."
        ],
        miss: [
          ["They did research on customers.", "Too vague: it doesn’t describe a method."],
          ["They held focus groups with customers.", "The scenario describes an emailed survey, not focus groups."],
          ["They used secondary-source research from industry reports.", "Harbor Bowl collected new data from its own customers, so this is primary research."]
        ]},
      {id: "B", verb: "Describe", prompt: "Describe a finding revealed by the research.",
        need: "State one specific, accurate finding from the figures, with numbers and the group it applies to.",
        check: ["My finding comes from the survey results.", "I included specific data, such as a percentage, a dollar amount, or a group.", "My numbers match the figures."],
        earn: [
          "52% of respondents ages 18–22 said they would visit late at night at least once a week, compared with 18% for breakfast.",
          "Respondents expect to spend $13.25 per late-night visit, $3.75 more than the $9.50 they expect to spend at breakfast.",
          "Respondents 31 and older prefer breakfast: 41% would visit weekly for breakfast, but only 9% late at night.",
          "Most respondents (480 of 800) are ages 18–22, the group most interested in late-night hours."
        ],
        miss: [
          ["Customers like Harbor Bowl.", "Not a finding from the data shown."],
          ["Most customers want breakfast.", "Inaccurate: only respondents 23 and older lean toward breakfast, and the largest group strongly prefers late night."],
          ["41% of 18–22-year-olds want breakfast.", "Inaccurate: 41% is the figure for ages 31 and older. For 18–22 it is 18%."]
        ]},
      {id: "C", verb: "Explain", prompt: "Explain how Harbor Bowl could use a finding from the research to achieve a business goal.",
        need: "Link a finding to an action (such as which hours to add, where, or how to promote them) and explain how the action helps reach a goal such as increasing revenue.",
        check: ["I used a specific finding from the survey.", "I described an action Harbor Bowl could take.", "I explained how it reaches a goal, such as increasing revenue or attracting customers."],
        earn: [
          "Over half (52%) of the 18–22 group, which makes up 60% of respondents, would visit weekly late at night, and late-night visitors expect to spend $13.25 per visit versus $9.50 at breakfast. So Harbor Bowl could stay open until midnight, which would bring in more visits and more money per visit, increasing revenue.",
          "Because 41% of respondents 31 and older would visit weekly for breakfast, Harbor Bowl could add breakfast only at locations near offices or graduate programs where older customers live and work, attracting new customers in the morning and increasing revenue.",
          "Since 52% of 18–22-year-olds would come late at night, Harbor Bowl could promote late-night hours on social media aimed at college students, attracting those customers during hours when it is now closed."
        ],
        miss: [
          ["Harbor Bowl should do what customers want.", "No specific finding, no specific action, no goal."],
          ["Harbor Bowl should stay open late.", "An action without a finding or an explanation of how it reaches a goal."],
          ["52% of 18–22-year-olds want late-night hours.", "This is only a finding (that’s Part B). Part C must add an action and how it achieves a goal."]
        ]}
    ],
    sample: [
      "(A) Harbor Bowl’s marketing team used a survey, a form of primary-source research. It emailed questions to 2,000 rewards members and collected quantitative answers from 800 of them about how often they would visit at breakfast and late at night and how much they would spend.",
      "(B) The survey found that 52% of respondents ages 18–22 would visit late at night at least once a week, compared with only 18% for breakfast. This group is also the largest, with 480 of the 800 respondents.",
      "(C) Harbor Bowl could use this finding to stay open until midnight. Its biggest customer group, college-age members, said they are much more likely to visit late at night, and late-night visitors expect to spend $13.25 per visit compared with $9.50 at breakfast. Adding hours when its main customers want to come, and when they spend more per visit, would increase Harbor Bowl’s revenue."
    ]
  }
};
