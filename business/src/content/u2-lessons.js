// Unit 2 (Marketing) lessons, one per topic, written from the Fall 2026 CED essential knowledge statements.
module.exports = {
  "2.1": {
    hook: "Two coffee shops open on the same street. One tries to please everyone. The other knows exactly who walks in at 7 a.m., what they order, and why. Which one is more likely to still be open in a year?",
    concept: [
      "Marketing is everything a business does to find customers’ problems, needs, and wants, and then to promote, sell, and deliver products that meet them. Customer data guides three big choices: which customers to serve, which products to make, and how to market those products effectively and profitably.",
      "Marketers collect two kinds of customer data. Demographic characteristics are measurable qualities of a population, such as age, sex, race, ethnicity, income, and location. Psychographic characteristics are interests, activities, values, and lifestyles. Data comes from digital tools (subscriber lists, online accounts, click-tracking software, tracking apps, social media monitoring), from traditional tools (surveys and interviews), and from other businesses that sell customer data.",
      "Market segmentation sorts potential customers into groups, called segments, that share demographic and psychographic characteristics. Target customers are the buyers most likely to purchase a product. A customer profile is a fictional description of one sample target customer, with demographics, psychographics, wants, needs, and preferences. Designing products and marketing for a target segment is usually more effective and less costly than trying to appeal to everyone.",
      "Businesses build customer relationships with personalized service, rewards programs for frequent buyers, and chances to give feedback, such as satisfaction surveys. Social media makes all of these easier. Strong relationships pay off in two ways. They lower customer acquisition cost, because satisfied customers refer new ones. They also raise the lifetime value of each customer, because loyal customers make repeat purchases.",
      "Customer data carries risks. Collecting people’s searches, purchases, card numbers, posts, and locations can violate their privacy, especially when they don’t know it is happening. Data that isn’t properly secured can lead to data breaches, fraud, and identity theft. Businesses must weigh the benefits of using data against the risks: losing customers, violating their own core values, and harming their reputation."
    ],
    example: {title: "Worked example: acquisition cost and lifetime value", steps: [
      "A gym spends $24,000 in a year on marketing, advertising, and sales, and gains 300 new members.",
      "Customer acquisition cost = total marketing, advertising, and sales costs ÷ customers acquired = $24,000 ÷ 300 = $80 per member.",
      "Each member pays $40 a month and stays 18 months on average. Lifetime value = $40 × 18 = $720.",
      "Each member is worth far more ($720) than it costs to sign one up ($80). Referrals lower the $80, and loyalty raises the $720."
    ]},
    terms: [
      ["Marketing", "All the activities a business does to identify customers’ problems, needs, and wants, and to promote, sell, and deliver products."],
      ["Demographic characteristics", "Measurable qualities of a population: age, sex, race, ethnicity, income, location."],
      ["Psychographic characteristics", "Interests, activities, values, and lifestyles."],
      ["Market segmentation", "Grouping potential customers into segments that share demographic and psychographic characteristics."],
      ["Target customers", "The buyers most likely to purchase a specific product because of their wants, needs, and preferences."],
      ["Customer profile", "A fictional description of one sample target customer."],
      ["Customer acquisition cost", "Total marketing, advertising, and sales costs ÷ number of customers acquired."],
      ["Lifetime value of a customer", "The estimated amount one customer will spend on a business’s products over time."],
      ["Data breach", "When stored data is accessed or stolen without permission."],
      ["Identity theft", "When someone uses another person’s personal information, such as a card or ID number, to commit fraud."]
    ],
    compare: {title: "Demographic or psychographic?", cols: ["Data about a customer", "Type"], rows: [
      ["Lives in Tacoma", "Demographic"], ["Earns $55,000 a year", "Demographic"], ["Is 16 years old", "Demographic"],
      ["Loves hiking and camping", "Psychographic"], ["Cares about animal welfare", "Psychographic"], ["Works out before school every day", "Psychographic"]
    ]},
    traps: [
      "Age, income, and location are demographic even when they come from a survey. Values and lifestyle are psychographic.",
      "A customer profile describes one fictional sample customer, not a whole segment or population.",
      "Customer acquisition cost divides all marketing, advertising, and sales costs by the new customers gained, not by everyone who saw an ad.",
      "Lifetime value is one customer’s spending over time. It is not the number of customers, and it is not revenue minus costs.",
      "Buying customer data is not illegal in itself. The risks are privacy, security, and reputation."
    ],
    exam: [
      "Expect acquisition-cost calculations from a table. Check which costs to include and which customers to divide by.",
      "Questions may ask which customer profile matches the data in a figure.",
      "Personal finance angle: online transactions and careless handling of personal information can expose consumers to privacy loss, identity theft, and fraud."
    ]
  },
  "2.2": {
    hook: "You walk into a store for one thing and leave with three. Did you decide that, or did the store decide it for you?",
    concept: [
      "Consumers buy goods and services to meet needs and wants. When rival products meet the same need, a consumer’s choice is shaped by price, differentiated features, availability, and advertising.",
      "Big, consequential purchases, like a car or a home, often follow a rational process: systematically comparing alternatives. That process finds the best fit, but it has costs, especially the time spent gathering information. Small, frequent purchases, like a coffee on the way to school, are usually habitual.",
      "Four kinds of factors shape buying decisions. Personal factors (age, sex, education, income, budget, occupation, lifestyle) affect what someone needs and can afford. Psychological factors (values and beliefs, perceptions, learning from past experience, motivations) shape attitudes and willingness to buy. Social and cultural factors (peers, family, social status, cultural norms, media) shape what seems acceptable or desirable. Situational influences (store design such as noise, lighting, and organization; timing; availability) create temporary conditions that encourage or discourage buying.",
      "A purchasing pattern is a consumer’s typical routine: when, how often, and how much they buy. It depends on where they live and work, their income, and the habits of family and friends. Laws change patterns by regulating what, when, and where people can buy, and consumer protection laws help people avoid unsafe or fraudulent products. When a law makes a product harder to get, consumers find substitutes. Technology changes patterns too: the internet in the 1990s and smartphones in the 2010s created new ways to shop, find information, and be entertained.",
      "Psychologist Robert Cialdini identified principles of influence that make people more likely to say yes. Marketers build sales tactics on all seven: reciprocity, scarcity, authority, consensus, liking, consistency, and unity. The table below matches each to a typical tactic.",
      "As a consumer, use what you know. Compare prices and the prices of alternatives against your budget, and consider a product’s impact on the environment and society. Notice how a price is advertised (“2 for $5” is not always a deal), weigh how much research a purchase deserves, and remember that agencies such as the Federal Trade Commission and the Consumer Financial Protection Bureau exist to protect buyers from unsafe products, unfair practices, and fraud."
    ],
    compare: {title: "Cialdini’s seven principles of influence", cols: ["Principle", "Why it works", "Marketing example"], rows: [
      ["Reciprocity", "We feel we owe something back after receiving something of value.", "Free samples, free trials, a free gift"],
      ["Scarcity", "The rarer something seems, the more we want it.", "“Only 2 left,” “limited-time offer”"],
      ["Authority", "We tend to follow experts and authority figures.", "A dentist endorses a toothpaste"],
      ["Consensus", "We tend to follow what most people do.", "Star ratings, “bestseller” badges"],
      ["Liking", "We are swayed by people we like or relate to.", "Relatable creators who look like the target customer"],
      ["Consistency", "We act in ways that match our self-image.", "“You’re a runner. Runners train every day.”"],
      ["Unity", "We are swayed by groups we feel part of.", "Members-only groups; inviting fans to co-create products"]
    ]},
    terms: [
      ["Rational decision-making process", "Systematically evaluating alternatives before buying; costs time to gather information."],
      ["Habitual purchase", "A routine buying decision made without much evaluation."],
      ["Personal factors", "Age, sex, education, income, budget, occupation, lifestyle."],
      ["Psychological factors", "Values and beliefs, perceptions, learning, motivations."],
      ["Social and cultural factors", "Peers, family, social status, cultural norms, media."],
      ["Situational influences", "Temporary conditions such as store design, timing, and availability."],
      ["Purchasing pattern", "A consumer’s typical routine for timing, frequency, and quantity of purchases."],
      ["Substitute product", "A different product that meets the same need or want."],
      ["Principles of influence", "Cialdini’s psychological factors that make people comply with a request."]
    ],
    traps: [
      "Consensus means following the crowd (ratings, reviews). Unity means belonging to a group (members-only, co-creation).",
      "Liking uses relatable people. Authority uses experts and credentials.",
      "Consistency appeals to self-image. Scarcity is about limited supply or limited time.",
      "A rational process is not free: it costs time and effort to gather information.",
      "Budget and income are personal factors. Values are psychological. Peers are social. Store layout and timing are situational."
    ],
    exam: [
      "Name the principle behind a short ad or sales tactic.",
      "Explain why a purchasing pattern changed after a new law or technology.",
      "Interpret data showing how display location or timing (situational influences) affects sales."
    ]
  },
  "2.3": {
    hook: "In 1985, Coca-Cola changed its famous recipe after taste tests showed people preferred a sweeter formula. Loyal fans revolted, and within about three months the original was back on shelves. The research measured taste, but it missed how attached people were to the original. Good research asks the right question in the right way.",
    concept: [
      "Market research collects detailed information about markets, products, and customer behavior to guide marketing decisions. Quantitative data is numerical and answers how many, how much, and how often. Qualitative data is descriptive, collected in words and images, and answers why and how.",
      "Before committing big resources to a new product, businesses use research to check three things. Is it desirable? It creates value for customers by solving a real problem (problem-solution fit). Is it feasible? The business can make and deliver it with its resources, technology, expertise, and time. Is it viable? It has the potential to be profitable. For existing products, research tracks customers’ changing needs, finds chances to innovate, and helps keep or grow market share.",
      "Secondary-source research gathers information that already exists in external sources: government, commercial, and academic publications and databases. It often covers market size (in dollars and in customers), trends, segments, the factors that influence customers, rivals, and the PESTEL factors shaping the market. Because it is more cost-effective than extensive primary research, businesses usually start here to assess the market landscape.",
      "Primary-source research gathers new data to test a business hypothesis, an assumption about a customer, product, or market. Choose the method by the data you need. Surveys give large amounts of quantitative data that reflect a population’s views. Focus groups and one-on-one interviews give in-depth qualitative data from a few people and allow follow-up questions. Experiments and observations capture behavior rather than opinions, in a controlled setting (experiment) or a natural one (observation). A/B testing, a type of experiment, measures real customers’ responses to two workable alternatives in a real-world setting.",
      "To avoid skewed data, use samples that are large enough and made up of the kinds of people you want to learn about, and ask unbiased questions with neutral wording. Even good research can’t always predict how customers and markets will respond, so businesses often have to act on limited, unclear, or contradictory data.",
      "Data visualizations help people see patterns and make evidence-based decisions. Choose the chart that fits the message: bar charts compare individual data points, stacked bar charts compare totals and the subcategories inside them, line graphs show trends over time, and pie charts show parts of a whole, such as each business’s market share."
    ],
    compare: {title: "Which research method?", cols: ["Method", "Data you get", "Use it when you need…"], rows: [
      ["Secondary-source research", "Existing data from outside sources", "Market size, trends, rivals, at low cost"],
      ["Survey", "Quantitative, from many people", "The views of a whole population"],
      ["Focus group / interview", "Qualitative, in depth, from a few people", "Detailed reasons, with follow-up questions"],
      ["Observation", "Behavior in a natural setting", "What people actually do, not what they say"],
      ["Experiment", "Behavior in a controlled setting", "Cause and effect under conditions you control"],
      ["A/B test", "Real responses to two alternatives", "Which of two workable options customers prefer"]
    ]},
    example: {title: "Pick the right chart", steps: [
      "Sales of one product for each of the last 5 years → line graph (trend over time).",
      "Revenue of five rival businesses this year → bar chart (compare individual data points).",
      "Total sales per year, split into three product lines → stacked bar chart (totals and their subcategories).",
      "Each business’s percentage of the market → pie chart (part to whole)."
    ]},
    terms: [
      ["Market research", "Collecting detailed information about markets, products, and customer behavior to guide marketing decisions."],
      ["Quantitative data", "Numerical data: how many, how much, how often."],
      ["Qualitative data", "Descriptive data in words and images: why and how."],
      ["Desirable", "Creates value for customers by achieving problem-solution fit."],
      ["Feasible", "Can be produced within the limits of resources, technology, expertise, and time."],
      ["Viable", "Has the potential to be profitable in a market."],
      ["Secondary-source research", "Gathering existing information from external sources."],
      ["Primary-source research", "Gathering new data directly, such as through surveys, interviews, observations, and experiments."],
      ["Business hypothesis", "An assumption about a customer, product, or market, tested before committing to a course of action."],
      ["A/B testing", "An experiment that measures real customer responses to two workable alternatives."],
      ["Skewed data", "Results distorted by a sample that is too small or unrepresentative, or by biased questions."],
      ["Leading question", "A question worded to push respondents toward a particular answer."]
    ],
    traps: [
      "A chart is not a research method. On FRQ 3 part A, describe how the information was gathered.",
      "Observation changes nothing. An experiment, including an A/B test, controls or varies the conditions.",
      "Surveys collect what people say. Observations and experiments capture what people do.",
      "Secondary means someone else already gathered it. Primary means the business gathers it new.",
      "A big sample is not enough: it must also reflect the population you care about."
    ],
    exam: [
      "FRQ 3 (Business Concept Application) asks you to describe the research method, describe a finding, and explain how the business could use a finding to reach a goal. See the FRQ 3 guide.",
      "Multiple-choice questions ask which method fits a research question, whether data support a hypothesis, and which chart fits a purpose."
    ]
  },
  "2.4": {
    hook: "Everything you own went through the same journey: someone noticed a problem, tested an idea, built prototypes, found the right message, made it at scale, and launched it. Then its life cycle began.",
    concept: [
      "Product development creates or improves a product through research and iteration. It usually has six stages.",
      "Ideation: generating ideas through market research, technical research and development (R&D), and brainstorming. Validation: testing ideas with potential customers, often with a minimum viable product (MVP), the simplest version that shows whether demand is high enough to be profitable (product-market fit).",
      "Design: sourcing materials, building prototypes, and estimating production and delivery costs. Developers decide key features such as functionality, user experience, size, color, and quality, and gather feedback on prototypes to learn who will buy and how they react to each feature. Messaging: creating the overall marketing strategy, including a value proposition (who the product serves, what problem or need it addresses, and how it is better than alternatives) and a positioning strategy that shapes how customers see the product compared with rivals.",
      "Production: building the product, using feedback from the design stage, setting the production process and supply chain, and matching production to demand. Launch: taking orders, distributing the final product, and marketing it to the target segment.",
      "Branding gives a business or product an identity that sets it apart, raises awareness, and builds loyalty. A strong brand reflects the business’s vision and the product’s value proposition so it appeals to target customers; a fast-delivery business might choose a brand that suggests speed. A brand identity can be a name, idea, term, symbol, or design, and businesses often protect it with a trademark. Some businesses also sell generic products for customers who care more about saving money than about brand names.",
      "Every product moves through a life cycle driven by changing demand. In the introduction stage, sales and revenue are low, so marketing builds awareness. In growth, sales rise at an increasing rate, production increases, and competitors enter, so marketing differentiates the product, improves quality, promotes the brand, and advertises. In maturity, sales flatten in a saturated market, so marketing works to keep market share through loyalty, differentiation, lower prices, and innovation. In decline, sales fall as customers switch to rivals or substitutes, so the business cuts costs, redesigns the product, or discontinues it."
    ],
    compare: {title: "Product life cycle", cols: ["Stage", "Sales", "Marketing focus"], rows: [
      ["Introduction", "Low", "Build brand awareness and first demand"],
      ["Growth", "Rising at an increasing rate; rivals enter", "Differentiate, improve quality, promote the brand, advertise"],
      ["Maturity", "Flat; saturated market", "Keep market share: loyalty, differentiation, lower prices, innovation"],
      ["Decline", "Falling", "Cut costs or redesign; maybe discontinue"]
    ]},
    example: {title: "Build a value proposition", steps: [
      "Who it serves: For busy families who pack lunches every day…",
      "What need it addresses: …our reusable bags replace hundreds of plastic bags a year…",
      "How it beats alternatives: …and seal tighter than any zipper bag."
    ]},
    terms: [
      ["Ideation", "Generating product ideas through research, R&D, and brainstorming."],
      ["Validation", "Testing a product idea with potential customers."],
      ["Minimum viable product (MVP)", "The simplest version of a product that tests whether demand is high enough."],
      ["Product-market fit", "Customer demand is high enough to generate profit."],
      ["Prototype", "An early model built to test features and gather feedback."],
      ["Value proposition", "Who the product serves, what need it addresses, and how it beats alternatives."],
      ["Product positioning", "Shaping how customers see a product compared with rivals."],
      ["Brand identity", "The name, idea, term, symbol, or design that distinguishes a business or product."],
      ["Trademark", "Legal protection for brand names, logos, and other brand elements."],
      ["Generic product", "An unbranded or store-brand product that appeals through lower cost."],
      ["Product life cycle", "Introduction, growth, maturity, and decline, driven by changing demand."]
    ],
    traps: [
      "Taking preorders for a product that isn’t built yet is validation with an MVP, not launch.",
      "Brainstorming is ideation. Prototypes are design. The value proposition is messaging.",
      "Growth means sales rising faster and competitors arriving. Maturity means sales have flattened. High sales alone doesn’t mean growth.",
      "Trademarks protect names and logos. Patents protect inventions.",
      "Product-market fit means demand is high enough to be profitable, not just that people like the idea."
    ],
    exam: [
      "Identify a product’s stage from a timeline or sales graph, then choose the matching marketing strategy.",
      "Choose the strongest value proposition or positioning message for a target customer."
    ]
  },
  "2.5": {
    hook: "Two skateboards cost the same to make. One sells for $70 and the other for $140. Both companies can be making the right call; it depends on what each is trying to achieve.",
    concept: [
      "A pricing strategy is how a business decides what to charge. Setting the right price is critical to a business’s viability, because price affects how many customers it attracts and keeps and how much revenue and profit it earns.",
      "Per-unit cost is the cost of producing and distributing one unit. Per-unit profit is price minus per-unit cost. A low price can win market share, but if the price is equal to or below per-unit cost, the product is not profitable.",
      "Value-based pricing sets the price on what customers think the product is worth; it fits highly differentiated or uniquely valuable products. Competitive pricing sets the price based on rivals’ prices (price matching): a business with a clearly better product may charge a premium, while one with little differentiation may price at or below rivals to gain share, giving up per-unit profit. Cost-based pricing sets the price to hit a desired per-unit profit, without considering perceived value or rivals’ prices; it suits businesses with clear costs they can explain to customers, such as construction contractors. Penetration pricing sets a low price, possibly below per-unit cost, planning to raise it later, to pull price-sensitive customers from rivals and grow market share quickly.",
      "Pricing power is the ability to raise prices without risking market share. Businesses in highly competitive markets with little differentiation have little pricing power. So do businesses whose customers respond strongly to price changes: raising the price can cut revenue, and cutting it may not raise sales enough to make up the difference. Businesses measure this responsiveness as price elasticity of demand. More elastic (responsive) demand limits price increases; more inelastic demand allows them. (You won’t have to calculate elasticity on the AP exam.)",
      "The law limits pricing power. Collusion, competitors agreeing to set a price, usually above the competitive market price, is illegal in the U.S. and many countries. Price gouging, raising prices on goods in high demand because of a crisis, is illegal in many states. Price discrimination, charging different customer segments different prices for the same product, is illegal when it is based on race, nationality, sex, or another protected status."
    ],
    compare: {title: "Pricing strategies", cols: ["Strategy", "How the price is set", "Best fit"], rows: [
      ["Value-based", "What customers believe the product is worth", "Highly differentiated or unique products"],
      ["Competitive", "Based on rivals’ prices (price matching)", "Crowded markets; premium if differentiated, at or below rivals if not"],
      ["Cost-based", "Per-unit cost + desired per-unit profit", "Clear, explainable costs, such as contractors"],
      ["Penetration", "Low (maybe below cost), raised later", "Entering a market and gaining share fast"]
    ]},
    example: {title: "Worked examples", steps: [
      "Per-unit profit: price $650; cost $520 + $30 shipping = $550; profit = $650 − $550 = $100 per unit. 48 units → $4,800 profit (revenue would be 48 × $650 = $31,200).",
      "Cost-based price: cost $8,000; desired profit 25% of cost = $2,000; price = $10,000.",
      "Revenue check: price $10 → $12 and tickets 5,000 → 3,500. Revenue $50,000 → $42,000. Customers responded strongly, so the price increase cut revenue."
    ]},
    terms: [
      ["Pricing strategy", "How a business decides what to charge."],
      ["Per-unit cost", "The cost to produce and distribute one unit."],
      ["Per-unit profit", "Price minus per-unit cost."],
      ["Value-based pricing", "Price based on customers’ perceived value."],
      ["Competitive pricing", "Price based on rivals’ prices (price matching)."],
      ["Cost-based pricing", "Price set to reach a desired per-unit profit."],
      ["Penetration pricing", "A low entry price, raised later, to grow market share quickly."],
      ["Pricing power", "The ability to raise prices without risking market share."],
      ["Price elasticity of demand", "How strongly customers respond to price changes. Elastic = very responsive; inelastic = not very responsive."],
      ["Collusion", "Competitors agreeing on prices; illegal in the U.S."],
      ["Price gouging", "Raising prices on goods in high demand because of a crisis; illegal in many states."],
      ["Price discrimination", "Different prices for different customer segments; illegal when based on a protected status."]
    ],
    traps: [
      "A low starting price that will rise later is penetration pricing, even if it is above cost.",
      "Matching rivals is competitive pricing. Pricing on customers’ perceived value is value-based.",
      "Profit = (price − per-unit cost) × units. Revenue = price × units. Don’t mix them up.",
      "Per-unit cost includes everything needed to make and deliver one unit, such as the wholesale price plus shipping.",
      "Price gouging needs a crisis. Collusion needs an agreement between competitors. Illegal discrimination needs a protected status."
    ],
    exam: [
      "Name the pricing strategy from a scenario with a price chart.",
      "Calculate per-unit and total profit, and judge whether a price is profitable."
    ]
  },
  "2.6": {
    hook: "A great product that customers can’t get to is a failed product. Place is the “how do I actually buy it?” part of marketing.",
    concept: [
      "Place means where and how customers get products: retail stores, company-owned stores, club memberships, or online. Place is set by a business’s marketing channels (also called distribution channels), the final stage of a supply chain. A marketing channel includes everyone needed to deliver a finished product to the final customer.",
      "Businesses that sell consumer products use business-to-consumer (B2C) channels, such as websites and retail stores. Businesses that sell business products use business-to-business (B2B) channels, such as industrial distributors.",
      "A direct channel connects a business straight to its customers with no intermediaries. An indirect channel includes intermediaries such as wholesalers and retailers. Some products legally require specific channels, such as prescription medications and products that pose health or safety risks.",
      "To choose a channel, businesses compare each option’s costs and potential profit, the customer experience it offers, and how well it reaches target customers. Direct channels, such as websites or company-owned stores, give more control over pricing and the customer experience, but they can cost more to set up, reach fewer customers, and require sales and distribution expertise. Indirect channels use partners’ expertise and networks to cut costs and reach more customers, but they can be hard to get into when distributors and retail space are already dominated by rivals."
    ],
    compare: {title: "Direct or indirect?", cols: ["", "Direct channel", "Indirect channel"], rows: [
      ["Examples", "Own website, company-owned stores", "Wholesalers, retail chains, distributors"],
      ["Control over price and experience", "More", "Less"],
      ["Cost and expertise", "Can cost more to set up; needs sales and distribution know-how", "Partners’ expertise can lower costs"],
      ["Reach", "Often more limited", "Partners’ networks reach more customers"],
      ["Main challenge", "Building it yourself", "Getting space when rivals dominate it"]
    ]},
    example: {title: "Worked example: more per unit isn’t always more", steps: [
      "Showroom (direct): 400 kayaks × $1,100 = $440,000 a year, minus $180,000 for rent and staff.",
      "Retail chain (indirect): 2,000 kayaks × $700 = $1,400,000 a year.",
      "The chain pays less per kayak but sells five times as many, so it brings in more total revenue. The trade-off: less control over price and the customer experience."
    ]},
    terms: [
      ["Place", "Where and how customers access products."],
      ["Marketing (distribution) channel", "Everyone needed to deliver a finished product to the final customer."],
      ["Supply chain", "The full path from resources to the final customer. Channels are its final stage."],
      ["Intermediary", "A business between the producer and the final customer, such as a wholesaler or retailer."],
      ["Direct channel", "Producer to customer, with no intermediaries."],
      ["Indirect channel", "Producer to customer through intermediaries."],
      ["B2C", "Business-to-consumer: selling consumer products to individuals."],
      ["B2B", "Business-to-business: selling business products to organizations."]
    ],
    traps: [
      "A consumer product sold through a retailer is still a B2C channel. B2B means the final customer is a business.",
      "A company-owned store is direct. Any wholesaler or retailer in between makes the channel indirect.",
      "Less money per unit through an intermediary can still mean more total revenue."
    ],
    exam: [
      "Classify a channel (direct or indirect, B2C or B2B).",
      "Compare channels using revenue, control, and reach from a table, then recommend one for a goal."
    ]
  },
  "2.7": {
    hook: "A billboard, a salesperson, a coupon, a flyer, and a news story can all sell the same sneaker. The skill is knowing which one fits the customer and the goal.",
    concept: [
      "A marketing campaign is a coordinated effort to promote a product using some or all of the tools in the promotional mix: media advertising, personal selling, sales promotion, direct marketing, and public relations. These tools communicate messages that differentiate products, build brand loyalty, and increase sales and revenue.",
      "Match the tool to how customers decide. A consequential purchase may need detailed, personal interaction. A routine purchase can usually be handled by messages through mass media or direct-marketing materials.",
      "Media advertising (TV, radio, newspapers, billboards) reaches a large number of people with the same message at the same time. Personal selling gives detailed product information or a demonstration, often through a sales pitch: a short presentation of the product’s value proposition. Sales promotions (discounts, coupons) speed up customer decisions or clear unsold inventory. Direct marketing (flyers, brochures) reaches many potential customers with a targeted message. Public relations (press releases, media interviews that lead to coverage) builds a favorable public image rather than pushing a specific sale.",
      "Digital marketing uses the internet and digital tools, such as websites, email, social media, and apps, to connect with and serve customers. In the early 2000s, businesses shifted marketing money away from newspaper, magazine, radio, and TV ads toward digital platforms. Digital tools can reach global audiences or targeted segments with more personalization and at lower cost. They also collect big data on how customers respond to marketing and what makes them more likely to buy. Personal selling allowed this on a small scale, but TV ads and billboards never could."
    ],
    compare: {title: "The promotional mix", cols: ["Tool", "Examples", "Best for"], rows: [
      ["Media advertising", "TV, radio, newspapers, billboards", "One message to many people at once"],
      ["Personal selling", "Sales pitches, demonstrations", "Costly or complex purchases that need detail"],
      ["Sales promotion", "Discounts, coupons", "Quick decisions; clearing inventory"],
      ["Direct marketing", "Flyers, brochures, mailers", "A targeted message to many potential customers"],
      ["Public relations", "Press releases, media interviews", "A favorable public image, not a specific sale"]
    ]},
    terms: [
      ["Marketing campaign", "A coordinated effort to promote a product using promotional-mix tools."],
      ["Promotional mix", "Media advertising, personal selling, sales promotion, direct marketing, public relations."],
      ["Sales pitch", "A short presentation that conveys a product’s value proposition."],
      ["Sales promotion", "Discounts and coupons that encourage quick decisions or clear inventory."],
      ["Direct marketing", "Targeted materials such as flyers and brochures."],
      ["Public relations", "Activities that earn media coverage and build a favorable image."],
      ["Digital marketing", "Using websites, email, social media, and apps to reach and serve customers."],
      ["Big data", "Large volumes of information about how customers respond to marketing."]
    ],
    traps: [
      "Public relations is about image, not closing a specific sale.",
      "Sales promotion means discounts and coupons for quick decisions or clearing inventory.",
      "Direct marketing targets a chosen list or area. Media advertising sends the same message to everyone.",
      "Digital ads can be personalized and tracked. Billboards cannot."
    ],
    exam: [
      "Choose the best tool for a goal: clearing inventory, informing nearby families, or demonstrating a costly product.",
      "Compare tools using cost per sale from a table."
    ]
  }
};
