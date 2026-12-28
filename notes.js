// Hand-editable. Background notes for each lake, paraphrased from trip reports, forums and
// Forest Service pages collected in December 2026. None of it has been checked on the ground.
// Your own notes and photos are NOT here: those are added on each lake's page and saved with the site.
const REGIONS = {
  west: 'Western Edge', chain: 'Crabtree', central: 'Central', cherry: 'Cherry Creek Granite',
  huck: 'Huckleberry Basin', emigrant: 'Emigrant Basin', crest: 'Granite Dome and Northern Crest'
};
// flow: raises a natural lake to release water in late summer. level: holds the lake about 3 ft higher.
const DAMS = {
  'snow-lake':'flow','bigelow-lake':'flow','huckleberry-lake':'flow','high-emigrant-lake':'flow','emigrant-meadow-lake':'flow',
  'middle-emigrant-lake':'flow','emigrant-lake':'flow','leighton-lake':'flow','long-lake':'flow','buck-lakes':'flow',
  'y-meadow-lake':'flow','bear-lake':'flow','cow-meadow-lake':'level','red-can-lake':'level','yellowhammer-lake':'level'
};
const ONE_NIGHT = ['camp-lake','bear-lake','grouse-lake','powell-lake','waterhouse-lake'];
const NO_STOCK = ['bear-lake','camp-lake','deer-lake','grouse-lake','powell-lake','waterhouse-lake','wood-lake'];
const NOTES = {
  'gem-lake':['Probably the busiest lake in the wilderness: one forum user counted 40 people passing through in a day.','The water is clearer and deeper than at its neighbors. The best campsites are at the south end.'],
  'piute-lake':['A crowded, shady rest stop on the Crabtree Trail. The water is murky.'],
  'jewelry-lake':['Takes the overflow when Gem Lake fills up.'],
  'deer-lake':['Takes some of the overflow from Gem Lake.'],
  'camp-lake':['The first lake in from Crabtree, and busy because of it. The crowds thin after the first few miles.'],
  'bear-lake':['A popular short trip, which is why the one-night limit applies.'],
  'grouse-lake':['On the Bell Meadow side, with aspens around the lake. A light-use trail climbs from here to Rosasco Lake.'],
  'powell-lake':['Crowded on July weekends.'],
  'chewing-gum-lake':['Crowded on July weekends.'],
  'y-meadow-lake':['Crowded on July weekends.','Not a natural lake: a 25-foot dam flooded a meadow and its stream to make it.'],
  'buck-lakes':['A regular destination for pack trips.','The map data shows three separate bodies of water here, and the figures cover all three.'],
  'wire-lakes':['The map data shows three separate lakes here, and the figures cover all three.'],
  'lewis-lakes':['Upper Lewis has trout and is one writer’s favorite in the group. It is also the usual base for Granite Dome, by the ridge west of the lake.','The figures cover all three lakes in the map data.'],
  'wood-lake':['Lightly used in recent reports. The west side is shallow and swampy; camping is better at the other end and on a wooded peninsula.','A cross-country route over granite slabs links it with Big Lake.'],
  'emigrant-lake':['The largest lake in the wilderness. Anglers come for a week at a time, and it is a stock destination.','Camp at either end. A use trail threads the boulders on the west side. Expect mosquitoes into August.'],
  'huckleberry-lake':['Used mostly by stock parties, with few backpackers. The horse camp is on the north shore.'],
  'lertora-lake':['On the horse trail above Huckleberry Lake. Quieter camps, and warm, shallow swimming.'],
  'long-lake':['Reports describe few people here.'],
  'black-bear-lake':['Remote, with rainbow trout reported to 16 inches. The last 350 feet up are steep.','The way from Twin Lakes needs route-finding: cairns disappear in overgrown meadows. The trail on to Bigelow Lake and down to Horse Meadow is easy to follow.'],
  'bigelow-lake':['Lightly used. Brushy at the outlet, more open away from it.','The old trail to Snow Lake is mostly gone, and people have climbed the wrong saddle after crossing the dam. Reports advise going only in fair weather with no snow, staying high and checking a bearing first.'],
  'snow-lake':['Camping is on the southwest shore. A proper trail starts again here, on an old tungsten mine road.','The route from Bigelow Lake is the hardest navigation in this part of the wilderness.'],
  'pingree-lake':['Good fishing, and getting more popular. A packer trail leaves the main trail about a quarter mile past the Gem Lake junction.','The way in is now an unmaintained route, not an official trail.'],
  'big-lake':['A forum favorite and a good base camp, with sandy beaches on the north and west sides.','The way in is now an unmaintained route. Slabs behind the lake start a cross-country route to Wood Lake.'],
  'hyatt-lake':['Remote and often empty. Tent sites take a while to find.','Approach by Bourland Creek and keep climbing across it. Don’t follow the creek to the west end.'],
  'rosasco-lake':['Eager trout and mixed campsites, up a light-use trail from Grouse Lake. The Cherry Creek crossing can be dangerous early in the season.'],
  'iceland-lake':['Off trail beneath Granite Dome. Several people report having it to themselves, even on holiday weekends. No fish.','Good campsites on the west and south sides, mostly on granite, so bring a way to anchor a tent on rock.'],
  'ridge-lake':['The safe way to reach Iceland Lake: a short, flat walk west and northwest from here. No fish.','A small unnamed lake between the two has good campsites and warm, shallow water.'],
  'sardella-lake':['Reached by wide granite ledges. A 30 to 50 foot granite cliff stands between here and Ridge Lake; people climb it soon after leaving Sardella.'],
  'kennedy-lake':['A known spot for hunters in the fall. Deer season starts after Labor Day.'],
  'yellowhammer-lake':['Site of the first of Fred Leighton’s check dams, built in 1920.']
};
const HAZARDS = {
  'iceland-lake':'Don’t cut straight to the east side: it ends in a cliff. Go by Ridge Lake. Don’t descend north toward Lower Relief Valley in bad weather. The slabs are steep, and an experienced solo hiker died there in a snowstorm.'
};
