function paras(lines) {
  return lines.map((line) => `<p>${line}</p>`).join("\n");
}

const essays = {
  cars: {
    topic: paras([
      `The cars desk is where EV News Desk files a vehicle. A price, a range, a delivery start, a market opening, or a change to a model you can buy or order belongs here. A story lands on this desk when the thing being counted is the car itself, even if a battery, a charger, or a rule sits in the background.`,
      `Prices stay as the source printed them. A starting price that includes delivery is not rewritten as a price that leaves delivery out. A laboratory range keeps the test the source named, whether that test is EPA, WLTP, or CLTC. The desk does not invent a conversion the source did not publish. A company launch price and a comparison from another model year stay in separate sentences.`,
      `Software on a car is still a cars story when the news is a version reaching vehicles, a country approval for assisted driving, or a feature a driver can switch on. The desk does not turn a supervised system into a claim that the car can be left in charge of a trip. Country counts stay attached to the person or the company that made the count. Two counts that use different maps, such as European Union countries and European countries, are not added together.`,
      `A factory, a profit line, or a charging contract usually belongs on another desk. The related stories on each article point sideways when the same company shows up elsewhere. This page lists every cars story, newest first. The date is the publication date. The summary is the desk's, and the sources are on the article. Nothing here is a ranking of vehicles or a recommendation to buy.`,
    ]),
    category: paras([
      `This category page is the dated shelf of cars stories. The <a href="/topics/cars/">cars topic hub</a> explains what the beat is for. This page is the file itself: every published cars story, newest first, with the summary the article already carries.`,
      `Use it when you want to see what changed on a given day, or when you arrived from an older link that used the category path. Each card opens the full story. The full story is where the figures live, next to the pages they came from. A summary that says a company says something is still that company's statement. A summary that names a regulator, a filing, or another publisher is pointing at that publisher. The article, not this list, shows which is which.`,
      `Stories appear here only after they leave draft status and pass the source check described on <a href="/sources-ethics/">Sources &amp; Ethics</a>. A draft, a scheduled item that is not public yet, and an item held for review are not on this shelf. If a headline looks too sure, open the article and read the sources before you repeat the number.`,
      `The cars file includes prices, ranges, deliveries, and driver assistance when the subject is the vehicle. Battery plants, charger contracts, and statutes are filed on their own desks even when a car is mentioned. To follow one company across beats, start from the related stories on the article.`,
    ]),
  },
  batteries: {
    topic: paras([
      `The batteries desk covers cells, packs, materials, and the factories that make them. A story is filed here when the news is the battery: a chemistry, a plant that has started shipping cells, a pack recall, a swap network, or a company whose product is the cell rather than the finished car.`,
      `Figures stay with the source that printed them. A company rate, such as cells per minute once a plant ramps, is the company's rate. Cash in a filing is a filing figure. A valuation in a funding round is the valuation the parties announced. It is not a share price the desk calculated. When two outlets describe the same quarter differently, the story says so instead of picking the cleaner number.`,
      `Chemistry names are not interchangeable. A lithium iron phosphate cell and a nickel based cell are different products. A license to use another company's process is not ownership of that company. The desk does not move a dollar figure from one battery maker onto another because both use the same chemistry word.`,
      `This page lists every batteries story, newest first. A used car check belongs here when the subject is the pack. A vehicle price that only mentions a battery size usually stays on the cars desk. The <a href="/guides/how-to-read-an-ev-sales-figure/">sales guide</a> explains why a reservation, a delivery, and a registration are different counts. The same care applies to a cell shipment versus a car handed to a customer.`,
    ]),
    category: paras([
      `This category page is the dated shelf of batteries stories. The <a href="/topics/batteries/">batteries topic hub</a> says what the beat covers. This page is the list: every published batteries story, newest first.`,
      `Read a card as a pointer, not as the evidence. The summary repeats the desk's own wording from the article. The article lists the public pages behind each claim, with a publisher and a date. If the summary says a company is shipping prototype cells, that is not a statement that customer cars are in driveways. If the summary quotes a filing, the filing is the source, and the desk has not audited the company.`,
      `Items reach this shelf only when they are published. Drafts and held copy are left off. The order is publication date, not the date of the event inside the story. A plant update and a later earnings note can sit far apart even when they describe the same site.`,
      `Use the industry shelf when the news is a profit, a SPAC, or a funding round, and this shelf when the news is the cell or the pack. Cross links on the article are there so the two files do not pretend to be one story.`,
    ]),
  },
  charging: {
    topic: paras([
      `The charging desk covers home charging, workplace charging, public charging, and power a vehicle can send back out. A story is filed here when the news is the charger, the session, the plug, the price of the electricity, or a feature that moves energy between a car and a building.`,
      `Three ideas stay apart. Charging level is about voltage and power. The <a href="/guides/how-to-read-an-ev-charging-claim/">charging guide</a> walks through Level 1, Level 2, and DC fast charging using the federal figures already in the desk's explainer. A payment handshake, such as plug and charge, is about how a session starts and who is billed. A count of ports is a census of equipment. It is not a promise that every port works on a given afternoon. Those numbers come from different sources, and they are not mixed in one sentence without saying so.`,
      `Company test times stay labeled as company tests. A federal description of a level is not a stopwatch for one network. Connector names are used the way the source uses them. An adapter is not treated as something every car can rely on.`,
      `This page lists every charging story, newest first. The cost of a home kilowatt hour and the price of a public session are different bills. The data page repeats only figures that already appear in a published story, with the publisher and the date named.`,
    ]),
    category: paras([
      `This category page is the dated shelf of charging stories. The <a href="/topics/charging/">charging topic hub</a> explains the beat. This page lines up the stories so you can see the sequence.`,
      `A headline about minutes, miles, or kilowatts is only as specific as the article under it. Open the story to see whether the figure is a federal example, a company test, or a port count from a named dataset. The shelf does not collapse those into one "charging speed." The guide on <a href="/guides/how-to-read-an-ev-charging-claim/">how to read a charging claim</a> is the longer version of that warning.`,
      `Publication order is not the order a network was built. An older explainer can sit under a newer contract story. Both stay, because the explainer is how the desk defines a level and the contract story is a later event. Drafts are not listed.`,
      `Cars stories sometimes mention a charge port because the vehicle changed. They stay on the cars shelf unless the news is the charger. Follow the related links on the article when one announcement touches both.`,
    ]),
  },
  policy: {
    topic: paras([
      `The policy desk covers laws, incentives, standards, and regulation. A story is filed here when the news is a statute, a bill, a tax, a duty, or an official restriction. The desk's rule is strict. A proposal is not a law. A negotiation that reporters describe as close is not a statute. Headlines say so when the status is anything short of adopted text.`,
      `Rates and dates are copied from the document or from the publisher that quoted the document. A per mile duty, a credit amount, or an excise change keeps the start date the source gave. The desk does not move a start date because a headline would be sharper. When the desk does arithmetic from a published formula, the story says the example is the desk's, not a figure the government printed.`,
      `This page lists every policy story, newest first. It is not legal advice. A reader who needs to know what applies to their own car, fleet, or import should read the cited document or ask a qualified adviser. The article links the public page. This list does not replace it.`,
      `The <a href="/editorial-policy/">editorial policy</a> explains how unfinished legislation is labeled. The <a href="/guides/how-to-read-an-ev-sales-figure/">sales guide</a> is separate. A tax change can affect sales, but the tax story and the registration story cite different documents.`,
    ]),
    category: paras([
      `This category page is the dated shelf of policy stories. The <a href="/topics/policy/">policy topic hub</a> says how the desk treats a bill that is not yet law. This page is the file of those stories, newest first.`,
      `Before you quote a card, open the article and check the status words. "Would," "proposed," "near a deal," and "starts on" a future date are not the same as "is in force." The summary tries to keep that difference. The sources at the bottom of the article are the check. A press summary of a bill is not the bill. When the desk has the official text, the story says so.`,
      `Stories are listed by the day the desk published them, not by the day a legislature might vote. An older credit story can still matter after a newer restriction story, because they answer different questions. Neither one is removed to make the shelf look current.`,
      `This shelf is not tax advice and not a compliance checklist. Confirm a rule that affects you with the office that issued it. Corrections to a misread document go through the <a href="/contact/">contact form</a>, and the fix is made on the article.`,
    ]),
  },
  industry: {
    topic: paras([
      `The industry desk covers companies, factories, capital, and markets. A story is filed here when the news is a profit, a plant, a contract, a funding round, or a shift in who is selling vehicles in a region. Deliveries of a named model can sit on the cars desk. The company result that contains those deliveries often sits here.`,
      `The desk separates a company statement from an independent count. "The company says" means the company published it. A registration agency, a filing, or another publisher is named when the figure comes from them. A sum the desk computed from company counts is labeled as the desk's arithmetic when the source page did not print that sum.`,
      `Reservations are not sales. A finished prototype is not series production. A funding announcement is not cash already spent on a factory. A SPAC combination that is expected to close later is not a completed listing, and a figure that says "up to" is not money already received. The <a href="/guides/how-to-read-an-ev-sales-figure/">guide to sales figures</a> sets those distinctions out at length.`,
      `This page lists every industry story, newest first. It is not investment advice. When a source mentions a share move, the story reports what that source said. The desk does not forecast a stock, and it does not tell you to buy or sell.`,
    ]),
    category: paras([
      `This category page is the dated shelf of industry stories. The <a href="/topics/industry/">industry topic hub</a> explains the difference between a company claim and an outside count. This page is the list of published stories on that beat.`,
      `Use the cards to find the article, then use the article's sources. A quarterly result, a plant tour claim, and a venture round can share a company name and still rest on different documents. The shelf does not merge them into a single health score for the firm. There is no score on this page.`,
      `Order is publication date. A story about a permit and a later story about production at the same site both remain, because the permit was news when it was filed and the output figure is a later fact. The desk does not delete the earlier story to hide a change.`,
      `Cars, batteries, charging, and policy have their own shelves. A factory story stays here even when the product is a car. Follow related links when you need the vehicle price or the cell chemistry. Those figures are not repeated on this list.`,
    ]),
  },
};

export default essays;
