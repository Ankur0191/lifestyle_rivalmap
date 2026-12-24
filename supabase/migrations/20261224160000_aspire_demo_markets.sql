-- Limit the Aspire demo to the selected public product pages. Preserve previous history.
do $$
declare
  workspace constant uuid := 'a16128cf-ec00-41b6-a3cb-d6c1600ea356';
begin
  if not exists (select from public.organizations where id=workspace) then return; end if;
  update public.rm_monitors set enabled=false,lease=null where organization_id=workspace and enabled;
  insert into public.rm_monitors (organization_id,label,url,depth,enabled,next_run)
  select workspace,s.label,s.url,2,true,now()-interval '1 minute'+s.ord*interval '1 second'
  from (values
    (0,'India · HDFC Bank · Infinia','https://www.hdfc.bank.in/credit-cards/infinia-credit-card'),
    (1,'India · ICICI Bank · Emeralde Private Metal','https://www.icici.bank.in/personal-banking/cards/credit-card/emeralde-private-metal-credit-card'),
    (2,'India · Axis Bank · Burgundy Private','https://www.axis.bank.in/burgundy-private'),
    (3,'India · SBI Card · AURUM','https://www.sbicard.com/en/personal/credit-cards/aurum-sbi-card.html'),
    (4,'India · American Express · Platinum Card','https://www.americanexpress.com/in/benefits/the-platinum-card/'),
    (5,'India · IndusInd Bank · Pinnacle','https://www.indusind.com/content/dam/indusind-corporate/Other/IBL_Pinnacle-Benefit-Guide.pdf'),
    (6,'India · Kotak Mahindra Bank · White Reserve','https://www.kotak.bank.in/en/personal-banking/cards/credit-cards/white-reserve-credit-card.html'),
    (7,'India · YES BANK · Marquee','https://www.yes.bank.in/personal-banking/yes-individual/cards/credit-cards'),
    (8,'India · IDFC FIRST Bank · Mayura','https://www.idfcfirstbank.com/content/dam/idfcfirstbank/pdf/news-media/press-release/IDFC-FIRST-Bank-unveils-the-Mayura-credit-card-the-ultimate-metal-card-for-the-discerning-traveller.pdf'),
    (9,'India · HSBC · Premier Global Concierge','https://www.hsbc.bank.in/premier/offers/special-offers/global-concierge-service-enjoy-24-7-global-concierge-services-that-brings-exceptional-experiences-to-life-30-09-2027/'),
    (10,'United States · American Express · Platinum Card','https://www.americanexpress.com/us/credit-cards/card/platinum/'),
    (11,'United States · Chase · Sapphire Reserve','https://www.chase.com/sapphire-cards/personal/reserve'),
    (12,'United States · Capital One · Venture X','https://www.capitalone.com/learn-grow/more-than-money/all-about-venture-x/'),
    (13,'United States · Citi · Strata Elite','https://www.citi.com/credit-cards/citi-strata-elite-credit-card'),
    (14,'United States · Bank of America · Premium Rewards Elite','https://www.bankofamerica.com/credit-cards/products/premium-rewards-elite-credit-card/'),
    (15,'United States · U.S. Bank · Altitude Reserve','https://rewards.usbank.com/benefits/card/AltitudeReserveBenefits/program-rules'),
    (16,'United States · Navy Federal Credit Union · Flagship Rewards','https://www.navyfederal.org/content/dam/nfculibs/pdfs/credit-debit-cards/flagship_brochure.pdf'),
    (17,'United States · Bilt Rewards · Palladium Card','https://newsroom.biltrewards.com/meetbiltcard2.0'),
    (18,'United States · Morgan Stanley · Platinum Card','https://global.americanexpress.com/card-benefits/view-all/morgan-stanley-platinum-card'),
    (19,'United States · Charles Schwab · Platinum Card','https://www.schwab.com/credit-cards/platinum-card'),
    (20,'Singapore · DBS · Vantage','https://www.dbs.com.sg/personal/cards/credit-cards/dbs-vantage-visa-infinite-card'),
    (21,'Singapore · OCBC · VOYAGE','https://www.ocbc.com/personal-banking/cards/voyage-credit-card-rewards.page'),
    (22,'Singapore · UOB · Visa Infinite Metal','https://www.uob.com.sg/personal/cards/privilege/visa-infinite-metal-card.page'),
    (23,'Singapore · Standard Chartered · Priority Private Global Experiences','https://www.sc.com/content/dam/sc/sg/en/promotions/docs/sg-priority-private-final-tncs.pdf'),
    (24,'Singapore · HSBC · Visa Infinite','https://www.hsbc.com.sg/credit-cards/products/visa-infinite/'),
    (25,'Singapore · Citi · Prestige','https://www.citibank.com.sg/credit-cards/rewards/prestige-credit-card/'),
    (26,'Singapore · American Express · Platinum Credit Card','https://www.americanexpress.com/sg/benefits/platinum-credit-card/index.html'),
    (27,'Singapore · Maybank · Visa Infinite','https://www.maybank2u.com.sg/en/personal/cards/credit/maybank-visa-infinite-card.page'),
    (28,'Singapore · Bank of Singapore · private banking','https://www.bankofsingapore.com/Homepage.html'),
    (29,'Singapore · Trust Bank · Freedom Credit Card','https://trustbank.sg/legal/trust-freedom-credit-card-key-facts-sheet/'),
    (30,'UK · HSBC · Premier World Elite','https://www.hsbc.co.uk/credit-cards/compare/premier-world-elite-mastercard/'),
    (31,'UK · Barclays · Premier Banking','https://www.barclays.co.uk/premier-banking/'),
    (32,'UK · NatWest · Premier Reward Black','https://www.natwest.com/premier-banking/current-accounts/premier-reward-black-account.html'),
    (33,'UK · Lloyds Bank · World Elite','https://www.lloydsbank.com/credit-cards/mastercard-world-elite.html'),
    (34,'UK · Santander · World Elite','https://www.santander.co.uk/personal/credit-cards/santander-world-elite-mastercard'),
    (35,'UK · American Express · Platinum Card','https://www.americanexpress.com/en-gb/credit-cards/platinum-card/'),
    (36,'UK · Coutts · Silk Card','https://www.coutts.com/private-banking/cards/silk-card.html'),
    (37,'UK · Halifax · Ultimate Reward','https://www.halifax.co.uk/bankaccounts/current-accounts/ultimate-reward-current-account.html'),
    (38,'UK · Royal Bank of Scotland · Premier Reward Black','https://www.rbs.co.uk/premier-banking/products/current-accounts/reward-black-account.html'),
    (39,'UK · Virgin Money · Virgin Atlantic Reward Plus','https://uk.virginmoney.com/cards/vaa-cards/reward-plus-terms/'),
    (40,'UAE · Emirates NBD · Concierge services','https://www.emiratesnbd.com/en/help-and-support/concierge-services'),
    (41,'UAE · First Abu Dhabi Bank · Elite Credit Card','https://www.bankfab.com/en-ae/personal/credit-cards/fab-elite-credit-card'),
    (42,'UAE · ADCB · Traveller','https://www.adcb.com/en/personal/cards/credit-cards/traveller-credit-card'),
    (43,'UAE · Mashreq · Solitaire','https://www.mashreq.com/uae/solitaire-welcome/solitaire-benefits/'),
    (44,'UAE · Dubai Islamic Bank · Prime Infinite','https://www.dib.ae/personal/cards/prime-infinite-card'),
    (45,'UAE · Emirates Islamic · Skywards Black','https://www.emiratesislamic.ae/en/cards/credit-cards/skywards-black-credit-card'),
    (46,'UAE · HSBC · Premier Credit Card','https://www.hsbc.ae/credit-cards/products/premier/'),
    (47,'UAE · Citi · Ultima','https://www.citibank.ae/credit-cards/travel/citi-ultima-credit-card'),
    (48,'UAE · Standard Chartered · Journey Credit Card','https://www.sc.com/ae/credit-cards/journey/'),
    (49,'UAE · ADIB · Emirates Skywards','https://www.adib.ae/en/personal/cards/emirates-skywards-cards/emirates-skywards-visa-infinite-card')
  ) s(ord,label,url)
  on conflict(organization_id,url) do update
  set enabled=true,depth=2,label=excluded.label,next_run=excluded.next_run;
  if (select count(*) from public.rm_monitors where organization_id=workspace and enabled)<>50 then
    raise exception 'Unexpected Aspire demo count';
  end if;
end $$;
