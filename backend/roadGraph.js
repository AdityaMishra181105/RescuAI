const roadNodes = {
  base_station: {
    id: "base_station",
    name: "Rescue Base Command",
    lat: 28.6100,
    lng: 77.2050
  },
  j1: {
    id: "j1",
    name: "Junction 1",
    lat: 28.6125,
    lng: 77.2090
  },
  j2: {
    id: "j2",
    name: "Junction 2",
    lat: 28.6150,
    lng: 77.2100
  },
  j3: {
    id: "j3",
    name: "Junction 3",
    lat: 28.6175,
    lng: 77.2130
  },
  j4: {
    id: "j4",
    name: "Junction 4",
    lat: 28.6190,
    lng: 77.2180
  },
  victim_site: {
    id: "victim_site",
    name: "Victim Location",
    lat: 28.6210,
    lng: 77.2250
  },
  ring1: {
    id: "ring1",
    name: "Ring Road South",
    lat: 28.6085,
    lng: 77.2140
  },
  ring2: {
    id: "ring2",
    name: "Ring Road East",
    lat: 28.6140,
    lng: 77.2170
  }
};

const roadEdges = [
  {
    id: "road_1",
    from: "base_station",
    to: "j1",
    name: "Central Rescue Road",
    distance: 0.5
  },
  {
    id: "road_2",
    from: "j1",
    to: "j2",
    name: "Main Delhi Road",
    distance: 0.6
  },
  {
    id: "road_3",
    from: "j2",
    to: "j3",
    name: "Emergency Highway",
    distance: 0.6
  },
  {
    id: "road_4",
    from: "j3",
    to: "j4",
    name: "Direct East Road",
    distance: 0.5
  },
  {
    id: "road_5",
    from: "j4",
    to: "victim_site",
    name: "Victim Access Road",
    distance: 0.4
  },

  // Ring Road alternative
  {
    id: "ring_1",
    from: "j1",
    to: "ring1",
    name: "Southern Relief Ring Road",
    distance: 0.7
  },
  {
    id: "ring_2",
    from: "ring1",
    to: "ring2",
    name: "Ring Road East",
    distance: 0.7
  },
  {
    id: "ring_3",
    from: "ring2",
    to: "j4",
    name: "Ring Road Connector",
    distance: 0.6
  }
];

module.exports = {
  roadNodes,
  roadEdges
};
