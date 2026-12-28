/* Friendly Tavern: hours, weekly events and favorites. Edit here; every page updates.
   Hours are in 24h time and run past midnight (25 = 1 AM). Days: 0 = Sunday. */
window.TAVERN = {
  lat: 27.833248, lon: -82.833158, zone: 'America/New_York',
  hours: { 0: [8, 24], 1: [9, 24], 2: [9, 24], 3: [9, 24], 4: [9, 24], 5: [9, 25], 6: [8, 25] },
  days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  allDay: { 2: 'Taco Tuesday', 3: 'Wing Wednesday', 5: 'Fish Fry Friday, all day' },
  events: [
    { days: [6, 0], from: 9, to: 12, name: 'Bloody Mary bar', note: 'Build your own, plus mimosa carafes', kind: 'drink' },
    { days: [5, 6, 0], from: 13, to: 17, name: 'Live music', kind: 'music' },
    { days: [1, 2, 3, 4, 5], from: 18, to: 19, name: 'Happy hour', kind: 'drink' },
    { days: [4, 0], from: 18, to: 22, name: 'Live music', kind: 'music' },
    { days: [0], from: 18, to: 24, name: 'Service industry night', note: '50% off', kind: 'deal' },
    { days: [2], from: 19, to: 21, name: 'Bingo', kind: 'game' },
    { days: [3], from: 19, to: 21, name: 'Trivia', kind: 'game' },
    { days: [5, 6], from: 21, to: 25, name: 'Karaoke', time: '9 PM to late', kind: 'music' }
  ],
  favorites: [
    { name: 'The OG Smash Burger', price: '$15', text: 'Double patty with caramelized onion, thick-cut bacon, USA cheese, butter pickles and house-made OG sauce on a toasted bun.' },
    { name: 'Sloppy Flamingo Nachos', price: '$16', text: 'Fritos scoops under sloppy ground beef, queso, green onion, fresh pico, pickled jalapeños and sour cream.' },
    { name: 'Bone-In Wings', price: '$16', text: 'Ten wings, nine flavors. Ask for “Bub’s Way”: Cajun dry rub, honey buffalo, then minced garlic on top.' },
    { name: 'Philly Cheesesteak', price: '$15', text: 'Prime chopped beef, Cooper sharp, mushrooms and caramelized onion on an Amoroso roll. Peppers are free.' },
    { name: 'Shrimp Skewers', price: '$20', text: 'Jumbo Cajun shrimp with pineapple pico on a bed of yellow rice, plus one side.' },
    { name: 'Churro Cheese Curds', price: '$12', text: 'Tossed in caramel glaze and dusted with cinnamon maple sugar.' },
    { name: 'Spicy Smash Burger', price: '$15', text: 'Double patty with hot honey bacon jam, pickled jalapeños, arugula and habanero jack.' },
    { name: 'Chicken & Waffles', price: '$14', text: 'Cornflake-breaded chicken on a fluffy waffle with scratch-made gojuchang maple syrup. Breakfast only.' }
  ]
};
