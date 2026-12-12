// Unit 2 (Marketing) · Practice Set 1
// Each question: id, ek (essential knowledge code), k (skill), d (1-3), st (scenario id or null), pf (personal finance),
// q (stem), c ([choice, why] with the correct choice first unless a is set), a (index of the correct choice), fix (keep choice order).
module.exports = {
  set: 1,
  stims: {
    u2s1a: {
      title: "SwingRight Golf",
      text: [
        "SwingRight Golf is a startup that makes a three-piece golf ball with a urethane cover, the kind of ball most tour players use, for junior and amateur golfers. SwingRight buys the balls from a contract manufacturer and sells them by the dozen on its own website. Its per-unit cost, including manufacturing, packaging, and shipping, is $24 per dozen.",
        "SwingRight’s founders believe their ball performs as well as rival urethane balls. To win customers quickly, they plan to charge $26 per dozen during the first year and raise the price once the brand has a loyal following.",
        "Before setting the price, SwingRight’s marketing team gathered rivals’ published prices from retailer websites and found each brand’s share of sales in a golf-industry report. The results are shown in Figures 1 and 2."
      ],
      figs: [
        {type: "bar", title: "Figure 1. Price per Dozen of Rival Urethane Golf Balls", cats: ["Apex Tour", "Linkstar", "Fairway Pro", "Ridgeback"], series: [{name: "Price per dozen", vals: [52, 48, 45, 36]}], fmt: "$", ylab: "Price per dozen", xlab: "Brand"},
        {type: "pie", title: "Figure 2. Share of U.S. Urethane Golf Ball Sales, by Revenue", data: [["Apex Tour", 46], ["Linkstar", 22], ["Fairway Pro", 17], ["Ridgeback", 9], ["All other brands", 6]], fmt: "%"}
      ]
    },
    u2s1b: {
      title: "Lumen Skincare",
      text: [
        "Lumen is a startup developing a sunscreen moisturizer for teens and young adults. Lumen’s founders hypothesized that customers ages 13–17 care most about price when choosing skincare, while customers ages 18–24 care most about ingredients.",
        "To test this hypothesis, Lumen surveyed 600 people who had bought a facial skincare product in the past month: 200 ages 13–17, 250 ages 18–24, and 150 ages 25–34. Respondents answered the question “Which factor matters MOST to you when you choose a skincare product?” The results are shown in the figure."
      ],
      figs: [
        {type: "sbar", title: "Figure 1. Factor That Matters Most When Choosing Skincare, by Age Group (percent of respondents)", cats: ["Ages 13–17", "Ages 18–24", "Ages 25–34"], series: [
          {name: "Price", vals: [30, 25, 20]},
          {name: "Ingredients", vals: [20, 40, 45]},
          {name: "Brand reputation", vals: [15, 20, 25]},
          {name: "Recommendations from friends or influencers", vals: [35, 15, 10]}
        ], fmt: "%", ylab: "Percent of respondents", xlab: "Age group"}
      ]
    },
    u2s1c: {
      title: "Kestrel Kayaks",
      text: [
        "Kestrel Kayaks designs lightweight folding kayaks that fit in a car trunk. Each kayak sells for $1,100. Kestrel currently sells only through its own website. To grow, it is considering one of the two additional marketing channels described in the table. Kestrel is also planning a marketing campaign for the summer season."
      ],
      figs: [
        {type: "table", title: "Two Marketing Channel Options for Kestrel Kayaks", cols: ["", "Company-owned showroom", "National outdoor-gear chain"], rows: [
          ["How it works", "Kestrel staff sell kayaks and offer test paddles on a nearby lake", "The chain buys kayaks from Kestrel and sells them in its stores"],
          ["New yearly cost to Kestrel", "$180,000 (rent and staff)", "None"],
          ["Amount Kestrel receives per kayak", "$1,100", "$700"],
          ["Expected kayaks sold per year", "400", "2,000"],
          ["Kestrel’s control over final price and customer experience", "High", "Low"],
          ["Where customers can buy", "Seattle area only", "120 stores in 30 states"]
        ]}
      ]
    }
  },
  qs: [
    // ---------- Questions 1–4: SwingRight Golf ----------
    {id: "u2s1-01", ek: "2.5.A.6", k: "1.B", d: 1, st: "u2s1a",
      q: "Which of the following pricing strategies does SwingRight plan to use during its first year?",
      c: [["Penetration pricing", "SwingRight will charge $26, far below every rival’s price ($36–$52), to win customers quickly, and it plans to raise the price later. A low entry price meant to rise once market share is won is penetration pricing."],
        ["Value-based pricing", "Value-based pricing sets the price on what customers think the product is worth. SwingRight believes its ball is as good as balls priced at $45–$52, yet it charges $26 on purpose to attract customers."],
        ["Cost-based pricing", "Cost-based pricing adds a desired profit to per-unit cost. SwingRight chose $26 to pull customers from rivals and plans to change it later; the $2 margin is a side effect, not the goal."],
        ["Competitive pricing", "Competitive pricing sets the price at or near rivals’ prices. $26 is $10 below even the cheapest rival, Ridgeback, at $36."]]},
    {id: "u2s1-02", ek: "2.5.A.2", k: "1.B", d: 2, st: "u2s1a", fix: 1, a: 0,
      q: "If SwingRight sells 5,000 dozen balls in its first year at its planned price, what will its total profit on those sales be, based on its per-unit cost?",
      c: [["$10,000", "Per-unit profit is price minus per-unit cost: $26 − $24 = $2 per dozen. 5,000 dozen × $2 = $10,000."],
        ["$50,000", "This multiplies 5,000 by $10, the gap between SwingRight’s price and Ridgeback’s $36 price. A rival’s price has nothing to do with SwingRight’s profit."],
        ["$120,000", "This is total cost: 5,000 × $24. Profit is what remains after cost is subtracted from revenue."],
        ["$130,000", "This is total revenue: 5,000 × $26. It ignores the $24 per-unit cost."]]},
    {id: "u2s1-03", ek: "2.5.B.1", k: "3.A", d: 2, st: "u2s1a",
      q: "Which of the following best explains why SwingRight is likely to have little pricing power when it enters the market?",
      c: [["Its ball is similar to several established rivals’ balls, so customers could easily switch if it raised its price.", "Pricing power is the ability to raise prices without losing market share. In a competitive market with little product differentiation, customers can easily switch, so a new brand has little pricing power."],
        ["Its per-unit cost is lower than every rival’s price, so it is not legally allowed to charge more than its rivals.", "No law limits a price because it is above cost. A low per-unit cost does not take away pricing power."],
        ["The market is a monopoly controlled by Apex Tour, which sets the price that every other brand must charge.", "Figure 2 shows at least four brands selling urethane balls. A monopoly has only one seller, and even a leader with 46% of sales does not set rivals’ prices."],
        ["Golfers who buy urethane balls do not respond to price changes, so the price SwingRight charges will not affect their choices.", "Customers who do not respond to price changes would give a business more pricing power, not less."]]},
    {id: "u2s1-04", ek: "2.3.B.2", k: "1.A", d: 1, st: "u2s1a",
      q: "Which of the following best describes the research method SwingRight’s marketing team used to gather the data in Figures 1 and 2?",
      c: [["Secondary-source research, because the team gathered existing information from outside sources", "Secondary-source research gathers information that already exists in external sources, such as commercial publications and databases. Rival prices and market shares are typical examples."],
        ["Primary-source research, because the team collected new data directly from golfers who might buy the ball", "The team did not survey, interview, observe, or test customers. It looked up information that others had already published."],
        ["A/B testing, because the team compared how real customers responded to two possible prices for the ball", "An A/B test measures real customer responses to two alternatives. SwingRight has not offered any price to customers yet."],
        ["Qualitative research, because prices and market shares explain why customers choose a brand", "Prices and market shares are numbers, so they are quantitative data. Qualitative data is descriptive and answers why and how."]]},

    // ---------- Questions 5–8 ----------
    {id: "u2s1-05", ek: "2.1.A.3", k: "1.A", d: 1, st: null,
      q: "A fitness app records that one user is 34 years old, lives in Denver, and earns about $70,000 a year. It also records that the user values outdoor adventure and likes to work out before sunrise. Which of the following correctly classifies this customer data?",
      c: [["Age, location, and income are demographic; values and habits are psychographic.", "Demographic characteristics are measurable qualities of a population, such as age, income, and location. Psychographic characteristics are interests, activities, values, and lifestyles."],
        ["All of the data is demographic, because every item describes a single, real person.", "Data about one person can be demographic or psychographic. Values and workout habits are psychographic."],
        ["Age and income are psychographic; location, values, and workout habits are demographic.", "This reverses the categories. Age and income are demographic, and values are psychographic."],
        ["Valuing adventure is demographic, because it can be measured with a survey question.", "Being collected by a survey does not make data demographic. A value such as loving adventure is psychographic."]]},
    {id: "u2s1-06", ek: "2.1.C.2", k: "1.B", d: 2, st: null, fix: 1, a: 3,
      q: "Last year, a tutoring company spent $30,000 on advertising, $12,000 on social media marketing, and $18,000 on its salespeople’s salaries. It gained 400 new customers. What was the company’s customer acquisition cost?",
      c: [["$45", "This uses only the salespeople’s salaries ($18,000 ÷ 400). Customer acquisition cost includes all marketing, advertising, and sales costs."],
        ["$75", "This uses only the advertising spending ($30,000 ÷ 400). Social media marketing and sales costs count too."],
        ["$105", "This leaves out the $18,000 in sales costs ($42,000 ÷ 400). Customer acquisition cost includes sales costs."],
        ["$150", "Customer acquisition cost = total marketing, advertising, and sales costs ÷ number of customers acquired. ($30,000 + $12,000 + $18,000) ÷ 400 = $60,000 ÷ 400 = $150."]]},
    {id: "u2s1-07", ek: "2.2.C.6", k: "1.A", d: 1, st: null, pf: 1,
      q: "A grocery store gives shoppers free samples of a new salsa, and many shoppers who try a sample then buy a jar. Which of Cialdini’s principles of influence does this tactic mainly rely on?",
      c: [["Reciprocity", "A free sample is a small gift. People tend to feel they owe something back after receiving something of value, such as buying the product."],
        ["Scarcity", "Scarcity makes a product seem rare, as in “limited-time offer.” Nothing suggests the salsa is in short supply."],
        ["Authority", "Authority relies on experts or credentials, such as a chef’s endorsement. No expert is involved."],
        ["Consistency", "Consistency appeals to a shopper’s self-image, such as “people like you buy this.” A free sample does not."]]},
    {id: "u2s1-08", ek: "2.2.A.2", k: "1.C", d: 1, st: null, pf: 1,
      q: "Jordan spent three weeks comparing safety ratings, fuel costs, and prices of several used cars before buying one. Jordan also buys the same brand of granola bar every week without comparing other brands. Which of the following best explains the difference?",
      c: [["People often evaluate big purchases rationally, but small, frequent purchases are often habitual.", "A big purchase like a car is worth the time it takes to evaluate alternatives systematically. A routine purchase like a snack is usually made out of habit."],
        ["Situational influences affect car purchases, but psychological factors affect granola bar purchases.", "Nothing in the scenario points to store design or timing. The difference is how carefully Jordan evaluates each purchase."],
        ["A rational decision-making process has no costs, so consumers use it only for expensive items.", "A rational process does have costs, especially the time spent gathering information. That cost is why people skip it for small purchases."],
        ["Consumer protection laws require buyers to compare several alternatives before buying a car.", "No law requires buyers to compare cars. Jordan chose to evaluate the options."]]},

    // ---------- Questions 9–12: Lumen Skincare ----------
    {id: "u2s1-09", ek: "2.3.C.2", k: "2.B", d: 2, st: "u2s1b",
      q: "Which of the following conclusions about Lumen’s hypothesis is best supported by the survey results?",
      c: [["It is partly supported: ingredients come first for ages 18–24, but for ages 13–17 recommendations, not price, come first.", "For ages 18–24, ingredients lead at 40%, as predicted. For ages 13–17, recommendations lead at 35%, ahead of price at 30%, so that half of the hypothesis is not supported."],
        ["The results fully support the hypothesis, because price is the single most important factor for customers ages 13–17.", "Price (30%) is second for ages 13–17. Recommendations from friends or influencers (35%) come first."],
        ["The results do not support any part of the hypothesis, because ingredients are not the top factor for any age group.", "Ingredients are the top factor for ages 18–24 (40%) and ages 25–34 (45%)."],
        ["The results cannot be used, because the survey included customers ages 25–34.", "Surveying an extra age group does not spoil the results for the two groups in the hypothesis. Each group’s answers can still be compared."]]},
    {id: "u2s1-10", ek: "2.3.D.4", k: "4.A", d: 2, st: "u2s1b",
      q: "Why is a stacked bar chart, like the one in the figure, an appropriate way to present Lumen’s survey results?",
      c: [["It shows each age group’s total and how the four factors divide that total.", "Stacked bar charts compare data and its subcategories. Each bar is one age group, and its segments show the share choosing each factor."],
        ["It is designed to show how a single value changes over time, such as sales by year.", "Showing a trend over time is the job of a line graph. The survey results are a snapshot, not a trend."],
        ["It shows only the most popular factor for each age group.", "Every factor appears in every bar, not just the top one. That is why the chart can show the full breakdown."],
        ["It displays customers’ answers in their own words, which is best for qualitative data.", "The figure shows percentages, which are quantitative. Answers in customers’ own words would be qualitative data."]]},
    {id: "u2s1-11", ek: "2.1.B.3", k: "1.C", d: 2, st: "u2s1b",
      q: "Lumen will first target customers ages 13–17. Based on the survey results, which of the following customer profiles would best help Lumen design its marketing for this target group?",
      c: [["Maya, 15, a student on a tight budget who buys products her friends and favorite creators recommend", "A customer profile is a fictional description of one sample customer. Maya matches the top two factors for ages 13–17: recommendations (35%) and price (30%)."],
        ["Daniel, 29, a nurse who reads ingredient labels carefully and buys from brands with strong reputations", "Daniel is outside the 13–17 target group. His preferences match the 25–34 group instead."],
        ["All consumers ages 13–34 who bought a skincare product in the past month", "This describes the whole population surveyed, not one sample customer. It is too broad to guide targeted marketing."],
        ["Priya, 16, a student who chooses products mainly by reading ingredient lists and ignores what her friends use", "Ingredients were the top factor for only 20% of 13–17-year-olds, while recommendations from friends or influencers were the top factor for 35%."]]},
    {id: "u2s1-12", ek: "2.2.C.5", k: "3.B", d: 2, st: "u2s1b",
      q: "Which of the following sales tactics would most likely persuade customers ages 13–17 to buy Lumen’s product, given the survey results?",
      c: [["Featuring teen skincare creators who look and talk like the target customers in short online videos", "This applies the liking principle: people are influenced by people they relate to. It also matches the 35% of 13–17-year-olds who rely most on friends’ or influencers’ recommendations."],
        ["Running national TV commercials in which a dermatologist explains each of the product’s active ingredients", "This uses authority and stresses ingredients, which matter most to older customers. Only 20% of 13–17-year-olds chose ingredients."],
        ["Announcing that only 500 bottles will ever be made", "Scarcity can create urgency, but the survey gives no sign it would work, and limiting supply of an everyday product would hurt sales."],
        ["Raising the price to signal premium quality", "Price was the top factor for 30% of 13–17-year-olds. A higher price would likely drive these customers away."]]},

    // ---------- Questions 13–16 ----------
    {id: "u2s1-13", ek: "2.2.B.2", k: "3.A", d: 1, st: null,
      q: "A city passes a law banning grocery stores from handing out single-use plastic bags. In the following months, sales of reusable tote bags in the city rise sharply. Which of the following best explains this change in consumers’ purchasing patterns?",
      c: [["The law made one product harder to get, so consumers switched to a substitute.", "Laws shape purchasing patterns when they regulate what consumers can buy. When a product becomes harder to obtain, consumers find substitutes, here reusable bags."],
        ["The law is a technological factor that made reusable bags available for the first time.", "A ban is a legal factor, not a technological one, and reusable bags existed before the law."],
        ["The law requires consumers to buy tote bags only from city-owned stores.", "The law limits what stores can hand out. It does not say where consumers must shop."],
        ["Consumers became more sensitive to price, so they switched to a more expensive kind of bag.", "Becoming more price-sensitive would push consumers toward cheaper products. The switch was caused by the ban."]]},
    {id: "u2s1-14", ek: "2.3.C.8", k: "4.B", d: 1, st: null,
      q: "A juice company wants to test the hypothesis that customers prefer less-sweet drinks. Which of the following survey questions is most likely to produce unbiased data?",
      c: [["“On a scale from 1 (not sweet at all) to 5 (very sweet), how sweet do you prefer your juice?”", "This question uses neutral wording and a balanced scale. It does not push respondents toward any answer."],
        ["“Don’t you agree that most juices are far too sugary?”", "This is a leading question. “Don’t you agree” and “far too sugary” push respondents to say yes."],
        ["“Doctors warn that added sugar is harmful to your health. Would you prefer a healthier, less-sweet juice?”", "Opening with a warning and calling one option “healthier” steers respondents toward less sweetness."],
        ["“How much do you love the rich, natural sweetness of our juices?”", "This question assumes respondents love the sweetness and uses flattering words. It invites positive answers."]]},
    {id: "u2s1-15", ek: "2.3.A.3", k: "2.C", d: 1, st: null,
      q: "A startup’s engineers confirm that the startup can build a solar-powered phone charger using existing technology and suppliers, within its budget, in six months. This evidence shows that the product is",
      c: [["feasible", "A product is feasible when the business can produce it within the limits of its resources, technology, expertise, and time. The engineers confirmed exactly that."],
        ["desirable", "A product is desirable when it creates value for customers by solving a problem they have. The engineers’ findings say nothing about customers."],
        ["viable", "A product is viable when it can be profitable. That needs evidence about demand, prices, and costs, not just whether it can be built."],
        ["differentiated", "A differentiated product has features that set it apart from rivals. Being buildable does not make it different from other chargers."]]},
    {id: "u2s1-16", ek: "2.4.A.3", k: "2.B", d: 2, st: null,
      q: "A startup that plans to sell a monthly box of international snacks builds a one-page website that shows a photo and description of the first box and takes preorders, before signing any contracts with suppliers. What is the startup most likely doing?",
      c: [["Using a minimum viable product to test whether demand is strong enough", "In the validation stage, a business tests a product idea with potential customers. A simple preorder page is a minimum viable product (MVP): the least the business can build to learn whether enough people will buy."],
        ["Launching its finished product and starting to market it to its target segment", "The launch stage distributes a finished product. The startup has no suppliers yet, so this is a test, not a launch."],
        ["Registering a trademark to protect its brand identity", "A trademark protects a brand name or symbol. Taking preorders tests demand; it does not protect a brand."],
        ["Conducting secondary-source research to estimate the size of the U.S. snack market", "Secondary research uses existing data from outside sources. Preorders are new data from real customers, so they are primary data."]]},

    // ---------- Questions 17–20: Kestrel Kayaks ----------
    {id: "u2s1-17", ek: "2.6.A.4", k: "1.A", d: 1, st: "u2s1c",
      q: "Which of the following correctly classifies the two channel options in the table?",
      c: [["The showroom is a direct channel, and the outdoor-gear chain is an indirect channel.", "In the showroom, Kestrel sells straight to customers with no intermediary. The chain is a retailer, an intermediary between Kestrel and final customers."],
        ["The showroom is an indirect channel, and the outdoor-gear chain is a direct channel.", "This reverses the terms. The chain stands between Kestrel and customers, which makes it indirect."],
        ["Both options are direct channels, because kayaks reach final customers through each one.", "Every channel eventually reaches final customers. A channel is indirect when an intermediary such as a retailer is involved, as with the chain."],
        ["Both options are business-to-business (B2B) channels, because Kestrel would work with another business.", "Kayaks are consumer products sold to final consumers, so both are business-to-consumer (B2C) channels. Retail stores are a typical B2C channel."]]},
    {id: "u2s1-18", ek: "2.6.B.1", k: "3.C", d: 2, st: "u2s1c",
      q: "Using the expected revenue Kestrel would receive each year as the criterion, which of the following statements correctly compares the two options?",
      c: [["The chain would bring Kestrel $1,400,000 a year, more than three times the showroom’s $440,000.", "Chain: 2,000 × $700 = $1,400,000. Showroom: 400 × $1,100 = $440,000. And that is before the showroom’s $180,000 yearly cost."],
        ["The showroom would bring in more revenue, because Kestrel receives $400 more for each kayak sold there.", "Kestrel does earn more per kayak in the showroom, but the chain sells five times as many kayaks, so its total revenue is much higher."],
        ["The two options would bring the same revenue, because both sell kayaks to final customers.", "Revenue depends on the amount received per kayak and the number sold, and both differ between the options."],
        ["The showroom would bring $1,100 a year, and the chain would bring $700 a year.", "These are the amounts per kayak, not per year. Multiply each by the number of kayaks expected to sell."]]},
    {id: "u2s1-19", ek: "2.7.A.5", k: "3.B", d: 2, st: "u2s1c",
      q: "Which promotional tool would best help Kestrel persuade first-time buyers to purchase a $1,100 folding kayak?",
      c: [["Personal selling, such as staff-led test paddles, because a costly purchase calls for detail and a demonstration", "Customers making consequential purchases often want personal, detailed interaction. Personal selling lets staff demonstrate the kayak and answer questions."],
        ["Billboard advertising near lakes and highways, because it gives each passing customer detailed, personalized information", "Billboards are media advertising: one short message to everyone who passes. They cannot give detailed or personal information."],
        ["Public relations, such as a press release, because public relations is mainly used to complete individual sales", "Public relations builds a favorable public image. It is not mainly used to close a specific sale."],
        ["A sales promotion such as a one-day coupon, because customers compare products most carefully when making routine purchases", "Customers compare products least carefully on routine purchases. A coupon also gives none of the detail a first-time kayak buyer needs."]]},
    {id: "u2s1-20", ek: "2.7.B.3", k: "1.C", d: 1, st: "u2s1c",
      q: "Kestrel also plans to run targeted social media ads. Which of the following is an advantage of these ads compared with traditional billboards?",
      c: [["The ads produce data on who clicks and buys, showing which messages work.", "Digital tools collect large amounts of data, known as big data, about how customers respond. Billboards cannot track who saw them or whether they bought."],
        ["The ads guarantee that every viewer sees the same message at the same time.", "Showing one message to everyone at once describes mass media advertising. Social media ads are often personalized and shown at different times."],
        ["The ads remove the need for Kestrel to identify its target customers.", "Targeted ads depend on knowing the target customer. Digital tools make targeting easier, not unnecessary."],
        ["The ads cost more per person reached, which signals higher quality to customers.", "Digital tools usually reach people at a lower cost than traditional tools, and cost per person does not signal quality."]]},

    // ---------- Questions 21–24 ----------
    {id: "u2s1-21", ek: "2.4.C.4", k: "1.C", d: 2, st: null,
      q: "Sales of a new brand of electric toothbrush have grown faster each year for three years, and several rival brands have recently entered the market. Which marketing strategy is most appropriate at this stage of the product life cycle?",
      c: [["Differentiating the toothbrush from rival products and advertising to promote the brand’s growth", "Fast-rising sales and new competitors mark the growth stage. Marketing focuses on differentiation, quality, brand promotion, and advertising."],
        ["Raising initial brand awareness because sales and revenue are still low", "Low sales and a focus on first awareness describe the introduction stage, not three years of fast growth."],
        ["Cutting costs and preparing to discontinue the product as customers switch to rival products or substitutes", "This fits the decline stage, when sales fall. Here sales are rising faster each year."],
        ["Cutting prices to hold market share in a saturated market where sales have flattened", "Flat sales in a saturated market describe the maturity stage. This toothbrush’s sales are still accelerating."]]},
    {id: "u2s1-22", ek: "2.4.B.4", k: "1.C", d: 1, st: null, pf: 1,
      q: "A supermarket chain sells its own store-brand cereal next to name-brand cereals at a lower price. Which of the following best explains why the chain offers the store-brand product?",
      c: [["Some customers care more about saving money than about brand names.", "Businesses sell generic products because some customers prioritize the cost savings associated with generic goods over branding."],
        ["Store-brand products cannot be trademarked, so they cost nothing to market.", "Store brands can be trademarked, and they still cost money to package and promote."],
        ["Federal law requires supermarkets to offer a generic version of every product.", "No such law exists. Offering a store brand is a business choice."],
        ["Generic products are always higher quality than name-brand products.", "Quality varies. The main appeal of generic products is a lower price, not higher quality."]]},
    {id: "u2s1-23", ek: "2.5.C.3", k: "1.A", d: 1, st: null,
      q: "Which of the following pricing practices would be illegal in the United States?",
      c: [["A car dealer charges customers of one nationality more than other customers for the same car.", "Price discrimination, charging different prices to different customer segments for the same product, is illegal when it is based on nationality, race, sex, or another protected status."],
        ["A movie theater charges less for afternoon shows than for evening shows.", "Pricing by time of day is not based on a protected status, so it is legal."],
        ["A coffee shop lowers its prices to match a nearby rival’s prices.", "Matching a rival’s prices is competitive pricing, a legal and common strategy."],
        ["A software company sets a low introductory price for its app and then raises the price a year later.", "That is penetration pricing, which is legal."]]},
    {id: "u2s1-24", ek: "2.7.A.6", k: "3.B", d: 1, st: null,
      q: "A clothing retailer still has hundreds of unsold winter coats in March. Which promotional tool would best help the retailer reduce this inventory quickly?",
      c: [["A sales promotion, such as a 40%-off clearance sale", "Sales promotions such as discounts and coupons are used to speed up customer decisions and to clear unsold inventory."],
        ["A press release about the retailer’s charity work", "Public relations builds a favorable image, not quick sales of a specific product."],
        ["A national TV campaign introducing next fall’s coat designs", "Advertising next season’s coats does nothing to move this winter’s leftover stock."],
        ["Personal selling, with staff giving each shopper a detailed demonstration of every coat", "A coat is a routine purchase, and one-on-one demonstrations are too slow and costly to clear hundreds of coats quickly."]]}
  ],
  frq: {
    id: "frq-u2-1",
    title: "Echo Audio enters the wireless-earbud market",
    method: "Secondary-source research",
    scenario: [
      "Echo Audio is a well-established company known for high-quality home speakers. It wants to enter the market for wireless earbuds: small, battery-powered headphones that connect to phones by Bluetooth. Echo’s first earbuds, called EchoBuds, would feature the rich sound that Echo’s speakers are known for.",
      "The wireless-earbud market is crowded, with four major brands. Auralis is known for pairing easily with its own phones, Beatline for celebrity endorsements, Tunebud for low prices, and Sonique for long battery life.",
      "Echo’s marketing and finance executives have been asked to develop a strategy to attract customers and gain market share for EchoBuds. They read reports from a market research firm, reviewed product tests published on technology websites, and studied the annual reports that the publicly traded rival companies are required to publish. Figure 1 shows each brand’s share of U.S. wireless-earbud revenue last year. Figure 2 shows the price of each brand’s best-selling model."
    ],
    figs: [
      {type: "pie", title: "Figure 1. U.S. Wireless-Earbud Market Share, by Revenue", data: [["Auralis", 41], ["Beatline", 23], ["Tunebud", 16], ["Sonique", 12], ["All other brands", 8]], fmt: "%"},
      {type: "bar", title: "Figure 2. Price of Each Brand’s Best-Selling Model", cats: ["Auralis", "Beatline", "Tunebud", "Sonique"], series: [{name: "Price", vals: [179, 199, 49, 129]}], fmt: "$", ylab: "Price", xlab: "Brand"}
    ],
    biz: "Echo Audio",
    goalHint: "The scenario names the goal: attract customers and gain market share for EchoBuds.",
    parts: [
      {id: "A", verb: "Describe", prompt: "Describe a market research method Echo Audio’s executives employed to gather the information represented in the scenario.",
        need: "Name the method and describe what it involves, using the scenario. Here that is secondary-source research: gathering existing information from external sources.",
        check: ["I named a method (secondary-source research).", "I said what the method involves, such as gathering existing data from outside sources.", "I tied it to the scenario: research firm reports, technology websites, rivals’ annual reports."],
        earn: [
          "Echo used secondary-source research: it gathered existing information from external sources, such as a market research firm’s reports and rivals’ annual reports.",
          "The executives studied rival companies’ published annual reports and technology websites to collect market share and pricing data, which is secondary-source research.",
          "Echo collected information that other organizations had already published, such as industry reports, to learn about its rivals and the market."
        ],
        miss: [
          ["Echo did market research.", "Too vague: it does not describe a method."],
          ["Echo surveyed customers about earbud prices.", "The scenario never mentions a survey. A response must describe a method actually used."],
          ["Echo used a pie chart and a bar chart.", "Charts present findings. They are not a way of gathering information."]
        ]},
      {id: "B", verb: "Describe", prompt: "Describe a finding revealed by the research.",
        need: "State one specific, accurate finding from the figures or scenario. Use numbers and name the brand.",
        check: ["My finding comes from the research (the figures or the rival information).", "I included specific data, such as a percentage or a price.", "My numbers are accurate."],
        earn: [
          "Auralis has the largest share of wireless-earbud revenue, at 41%.",
          "Beatline charges the most for its best-selling model ($199) but holds only the second-largest share of revenue (23%).",
          "Together, Auralis and Beatline hold 64% of U.S. earbud revenue.",
          "No major brand’s best-selling model is priced between Tunebud’s $49 and Sonique’s $129.",
          "Tunebud’s best-seller costs $49, $130 less than Auralis’s $179 model, yet Tunebud holds 16% of revenue."
        ],
        miss: [
          ["The earbud market is very competitive.", "This is in the scenario’s introduction and uses no data the research revealed. Add a specific number."],
          ["EchoBuds have the best sound.", "This is Echo’s claim about its own product, not a finding from the research."],
          ["Sonique has 16% of the market.", "Inaccurate: Sonique has 12%. Tunebud has 16%."]
        ]},
      {id: "C", verb: "Explain", prompt: "Explain how Echo Audio could use a finding from the research to achieve a business goal.",
        need: "Connect three things: a finding from the research, an action Echo could take, and how that action helps reach a goal such as attracting customers or gaining market share.",
        check: ["I used a specific finding from the research.", "I described an action Echo could take (price, positioning, target customers, promotion).", "I explained how the action helps achieve a goal, using “because” or “which would.”"],
        earn: [
          "No major brand sells its best-seller between $49 and $129, so Echo could price EchoBuds at about $99 for customers who want better sound than Tunebud offers without paying Auralis or Beatline prices. Filling that gap would attract customers and help Echo gain market share.",
          "Beatline holds 23% of revenue even though its best-seller costs $199, which shows customers will pay a premium for a strong brand. Echo could use value-based pricing and promote its reputation for rich sound to win premium buyers and achieve competitive advantage.",
          "Auralis leads with 41% of revenue and is known for pairing with its own phones. Echo could position EchoBuds on sound quality instead, differentiating them so they attract customers away from Auralis and help Echo gain market share."
        ],
        miss: [
          ["Echo should make good earbuds so it can make money.", "No finding from the research is used, and no specific action is explained."],
          ["Echo could lower its prices.", "No finding is cited, and the response does not explain how the action reaches a goal."],
          ["Auralis has 41% of the market, which is the most.", "This only repeats a finding. Part C needs an action and an explanation of how it reaches a goal."]
        ]}
    ],
    sample: [
      "(A) Echo’s executives used secondary-source research. Instead of collecting new data from customers, they gathered information that already existed in external sources: a market research firm’s reports, product tests on technology websites, and the annual reports that rival companies publish.",
      "(B) The research shows that Auralis has the largest share of U.S. wireless-earbud revenue, 41%, and that Auralis and Beatline together hold 64%. It also shows a gap in prices: no major brand’s best-selling model costs between Tunebud’s $49 and Sonique’s $129.",
      "(C) Echo could use the price gap to set EchoBuds’ price at about $99. Customers who want better sound than a $49 pair but don’t want to pay $179 or $199 have no major brand aimed at them, so a $99 price backed by Echo’s reputation for rich sound would attract those customers. Winning this overlooked group would help Echo gain market share in a crowded market."
    ]
  }
};
