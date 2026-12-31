import type { OsVersionId } from "./osGenerations";

export type HardwareSlotKind =
  | "motherboard"
  | "cpu"
  | "ram"
  | "storage"
  | "optical"
  | "sound"
  | "network"
  | "monitor"
  | "os_disc"
  | "media_disc";

export interface MotherboardSpec {
  readonly partId: string;
  readonly name: string;
  readonly ramSlots: number;
  readonly maxRamMbPerSlot: number;
  readonly cpuSocket: "socket_478" | "socket_a";
}

export interface CpuSpec {
  readonly partId: string;
  readonly name: string;
  readonly tier: number;
  readonly clockMhz: number;
  readonly socket: "socket_478" | "socket_a";
  readonly cpuUnitsPerMinute: number;
}

export interface RamStickSpec {
  readonly partId: string;
  readonly name: string;
  readonly sizeMb: number;
  readonly speedLabel: string;
}

export interface StorageSpec {
  readonly partId: string;
  readonly name: string;
  readonly capacityBytes: number;
  readonly rpm: number;
}

export interface OpticalDriveSpec {
  readonly partId: string;
  readonly name: string;
  readonly canWriteCd: boolean;
  readonly speedLabel: string;
}

export interface SoundCardSpec {
  readonly partId: string;
  readonly name: string;
  readonly richAudio: boolean;
}

export interface NetworkCardSpec {
  readonly partId: string;
  readonly name: string;
  readonly connectionTierId: string;
  readonly speedLabel: string;
}

export interface MonitorSpec {
  readonly partId: string;
  readonly name: string;
  readonly kind: "crt_curved_14" | "crt_standard_15" | "crt_flat_17" | "lcd_early_15";
  readonly curvature: number;
  readonly scanlineIntensity: number;
  readonly bloomIntensity: number;
  readonly flicker: boolean;
}

export interface OpticalDiscSpec {
  readonly partId: string;
  readonly title: string;
  readonly discKind: "os_installer" | "audio_cd" | "photo_cd";
  readonly osTarget?: OsVersionId;
  readonly description: string;
}

export interface HardwareCatalogPart {
  readonly partId: string;
  readonly slotKind: HardwareSlotKind;
  readonly displayName: string;
  readonly shortSpec: string;
  readonly description: string;
  readonly retailPriceCents: number;
  readonly usedPriceCents?: number;
  readonly inPhysicalShop: boolean;
  readonly inTechMart: boolean;
  readonly inBidBay: boolean;
  readonly motherboard?: MotherboardSpec;
  readonly cpu?: CpuSpec;
  readonly ram?: RamStickSpec;
  readonly storage?: StorageSpec;
  readonly optical?: OpticalDriveSpec;
  readonly sound?: SoundCardSpec;
  readonly network?: NetworkCardSpec;
  readonly monitor?: MonitorSpec;
  readonly disc?: OpticalDiscSpec;
}

export interface ModularPcHardware {
  readonly motherboard: MotherboardSpec;
  readonly cpu: CpuSpec;
  readonly ramSticks: readonly RamStickSpec[];
  readonly storage: StorageSpec;
  readonly opticalDrive: OpticalDriveSpec;
  readonly soundCard: SoundCardSpec;
  readonly networkCard: NetworkCardSpec;
  readonly monitor: MonitorSpec;
  readonly insertedDisc: OpticalDiscSpec | null;
}

export interface OwnedHardwarePart {
  readonly ownedId: string;
  readonly partId: string;
  readonly acquiredDay: number;
  readonly source: "starter_spare" | "byte_and_circuit" | "techmart_parcel" | "bidbay_parcel" | "gift" | "removed_from_pc";
}

export type HardwareInstallError =
  | "pc_must_be_powered_off"
  | "part_not_found"
  | "ram_slots_full"
  | "ram_exceeds_motherboard_limit"
  | "cpu_socket_mismatch"
  | "disc_requires_optical_drive"
  | "not_installable_part";

export type HardwareActionResult =
  | {
      readonly ok: true;
      readonly hardware: ModularPcHardware;
      readonly returnedPartId: string | null;
      readonly summary: string;
    }
  | {
      readonly ok: false;
      readonly error: HardwareInstallError;
      readonly reason: string;
    };

export const HARDWARE_CATALOG: readonly HardwareCatalogPart[] = [
  {
    partId: "hw_mb_atx_478",
    slotKind: "motherboard",
    displayName: "AlderTech S478-M ATX Board",
    shortSpec: "Socket 478 · 2 RAM Slots (up to 512 MB/slot)",
    description: "Dependable 2004 micro-ATX board supporting up to 1024 MB total memory.",
    retailPriceCents: 6800,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    motherboard: {
      partId: "hw_mb_atx_478",
      name: "AlderTech S478-M ATX Board",
      ramSlots: 2,
      maxRamMbPerSlot: 512,
      cpuSocket: "socket_478",
    },
  },
  {
    partId: "hw_mb_pro_478",
    slotKind: "motherboard",
    displayName: "Orion Pro-478 Deluxe Board",
    shortSpec: "Socket 478 · 3 RAM Slots (up to 512 MB/slot)",
    description: "Upgraded 3-slot workstation board allowing up to 1.5 GB RAM for Orion 7.0.",
    retailPriceCents: 8900,
    usedPriceCents: 5400,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    motherboard: {
      partId: "hw_mb_pro_478",
      name: "Orion Pro-478 Deluxe Board",
      ramSlots: 3,
      maxRamMbPerSlot: 512,
      cpuSocket: "socket_478",
    },
  },
  {
    partId: "hw_cpu_celeron_24",
    slotKind: "cpu",
    displayName: "Celeron 2.4 GHz (Socket 478)",
    shortSpec: "2.4 GHz · Tier 1",
    description: "Budget single-core desktop processor that ships in Room 206's starter tower.",
    retailPriceCents: 4500,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    cpu: {
      partId: "hw_cpu_celeron_24",
      name: "Celeron 2.4 GHz",
      tier: 1,
      clockMhz: 2400,
      socket: "socket_478",
      cpuUnitsPerMinute: 100,
    },
  },
  {
    partId: "hw_cpu_p4_28",
    slotKind: "cpu",
    displayName: "Pentium 4 2.8 GHz HT (Socket 478)",
    shortSpec: "2.8 GHz · Tier 2 · Faster Multitasking",
    description: "Smoothly runs Voyager 3, Pulse 6, RetroAmp, and PhotoBox together without hitching.",
    retailPriceCents: 8200,
    usedPriceCents: 4900,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    cpu: {
      partId: "hw_cpu_p4_28",
      name: "Pentium 4 2.8 GHz HT",
      tier: 2,
      clockMhz: 2800,
      socket: "socket_478",
      cpuUnitsPerMinute: 185,
    },
  },
  {
    partId: "hw_cpu_p4_32",
    slotKind: "cpu",
    displayName: "Pentium 4 3.2 GHz Extreme (Socket 478)",
    shortSpec: "3.2 GHz · Tier 3 · Workstation Class",
    description: "Top-bin Socket 478 processor built for heavy photo editing and Orion 7.0 glass effects.",
    retailPriceCents: 11800,
    usedPriceCents: 7400,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: false,
    cpu: {
      partId: "hw_cpu_p4_32",
      name: "Pentium 4 3.2 GHz Extreme",
      tier: 3,
      clockMhz: 3200,
      socket: "socket_478",
      cpuUnitsPerMinute: 260,
    },
  },
  {
    partId: "hw_ram_128",
    slotKind: "ram",
    displayName: "128 MB DDR-266 Stick",
    shortSpec: "128 MB RAM Module",
    description: "Affordable memory stick pulled from a local office lease.",
    retailPriceCents: 1800,
    usedPriceCents: 1100,
    inPhysicalShop: true,
    inTechMart: false,
    inBidBay: true,
    ram: {
      partId: "hw_ram_128",
      name: "128 MB DDR-266",
      sizeMb: 128,
      speedLabel: "DDR-266",
    },
  },
  {
    partId: "hw_ram_256",
    slotKind: "ram",
    displayName: "256 MB DDR-333 Value Stick",
    shortSpec: "256 MB RAM Module",
    description: "Pairs with your starter 256 MB stick to reach 512 MB for Orion OS 6.0.",
    retailPriceCents: 3200,
    usedPriceCents: 2100,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    ram: {
      partId: "hw_ram_256",
      name: "256 MB DDR-333",
      sizeMb: 256,
      speedLabel: "DDR-333",
    },
  },
  {
    partId: "hw_ram_512",
    slotKind: "ram",
    displayName: "512 MB DDR-400 Crucial Stick",
    shortSpec: "512 MB RAM Module · Unlocks PhotoBox & Orion 7",
    description: "High-density 512 MB stick. Combine with 256 MB for 768 MB (PhotoBox 3.0) or another 512 MB for 1 GB (Orion 7.0).",
    retailPriceCents: 5600,
    usedPriceCents: 3800,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    ram: {
      partId: "hw_ram_512",
      name: "512 MB DDR-400",
      sizeMb: 512,
      speedLabel: "DDR-400",
    },
  },
  {
    partId: "hw_hdd_20gb",
    slotKind: "storage",
    displayName: "20 GB IDE Hard Drive (5400 RPM)",
    shortSpec: "20 GB IDE",
    description: "Starter beige-box IDE drive with audible seek chatter.",
    retailPriceCents: 3500,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    storage: {
      partId: "hw_hdd_20gb",
      name: "20 GB IDE (5400 RPM)",
      capacityBytes: 20_000_000_000,
      rpm: 5400,
    },
  },
  {
    partId: "hw_hdd_40gb",
    slotKind: "storage",
    displayName: "40 GB MaxSpin IDE Drive (5400 RPM)",
    shortSpec: "40 GB IDE · Doubles Storage",
    description: "Plenty of room for Orion 6.0, downloaded utilities, and RetroAmp music folders.",
    retailPriceCents: 4400,
    usedPriceCents: 2700,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    storage: {
      partId: "hw_hdd_40gb",
      name: "40 GB MaxSpin IDE (5400 RPM)",
      capacityBytes: 40_000_000_000,
      rpm: 5400,
    },
  },
  {
    partId: "hw_hdd_80gb",
    slotKind: "storage",
    displayName: "80 GB Barracuda IDE Drive (7200 RPM)",
    shortSpec: "80 GB IDE · 7200 RPM Fast Seek",
    description: "Spacious 7200 RPM drive built for Orion 7.0, 35mm scans, and large archives.",
    retailPriceCents: 6900,
    usedPriceCents: 4500,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: false,
    storage: {
      partId: "hw_hdd_80gb",
      name: "80 GB Barracuda IDE (7200 RPM)",
      capacityBytes: 80_000_000_000,
      rpm: 7200,
    },
  },
  {
    partId: "hw_opt_cdrom_24x",
    slotKind: "optical",
    displayName: "24x IDE CD-ROM Drive",
    shortSpec: "24x Read-Only Optical",
    description: "Standard beige CD-ROM drive for reading Orion OS install discs and audio CDs.",
    retailPriceCents: 1800,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    optical: {
      partId: "hw_opt_cdrom_24x",
      name: "24x IDE CD-ROM Drive",
      canWriteCd: false,
      speedLabel: "24x Read",
    },
  },
  {
    partId: "hw_opt_cdrw_52x",
    slotKind: "optical",
    displayName: "52x32x52x CD-RW Burner Drive",
    shortSpec: "52x Read / CD-R Burner",
    description: "Fast quiet optical drive capable of burning mixtape CD-Rs like Luca trades at school.",
    retailPriceCents: 3100,
    usedPriceCents: 1800,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    optical: {
      partId: "hw_opt_cdrw_52x",
      name: "52x CD-RW Burner",
      canWriteCd: true,
      speedLabel: "52x Read/Write",
    },
  },
  {
    partId: "hw_snd_sb16",
    slotKind: "sound",
    displayName: "SoundWave 16 PCI Audio",
    shortSpec: "16-bit Stereo Audio",
    description: "Classic 16-bit desktop audio card for OS chimes and RetroAmp playback.",
    retailPriceCents: 2000,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    sound: {
      partId: "hw_snd_sb16",
      name: "SoundWave 16 PCI",
      richAudio: false,
    },
  },
  {
    partId: "hw_snd_audigy",
    slotKind: "sound",
    displayName: "AcousticLive 24-Bit PCI Sound Card",
    shortSpec: "24-Bit Rich Audio · Equalizer Boost",
    description: "Crisp sound card recommended by Sam for RetroAmp late-night sessions.",
    retailPriceCents: 3600,
    usedPriceCents: 2200,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    sound: {
      partId: "hw_snd_audigy",
      name: "AcousticLive 24-Bit PCI",
      richAudio: true,
    },
  },
  {
    partId: "hw_net_modem_56k",
    slotKind: "network",
    displayName: "V.90 56k Dial-Up Voice/Fax Modem",
    shortSpec: "56 kbps Dial-Up (420 KB/game-min)",
    description: "Requires dialing up the motel phone jack; loud nostalgic handshake.",
    retailPriceCents: 1500,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    network: {
      partId: "hw_net_modem_56k",
      name: "V.90 56k Dial-Up Modem",
      connectionTierId: "conn_dialup_56k",
      speedLabel: "56k Dial-Up",
    },
  },
  {
    partId: "hw_net_dsl_256k",
    slotKind: "network",
    displayName: "AlderNet 256k DSL PCI Adapter",
    shortSpec: "256 kbps Always-On DSL (4.5x faster)",
    description: "Eliminates dial-up handshakes and cuts installer download times dramatically.",
    retailPriceCents: 2800,
    usedPriceCents: 1900,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    network: {
      partId: "hw_net_dsl_256k",
      name: "AlderNet 256k DSL PCI",
      connectionTierId: "conn_dsl_256k",
      speedLabel: "256k DSL",
    },
  },
  {
    partId: "hw_net_dsl_512k",
    slotKind: "network",
    displayName: "Hometown 512k Broadband PCI Card",
    shortSpec: "512 kbps Broadband (9x faster)",
    description: "Always-on 512k line that loads MyPlace galleries and FlashFetch queues smoothly.",
    retailPriceCents: 4800,
    usedPriceCents: 3100,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    network: {
      partId: "hw_net_dsl_512k",
      name: "Hometown 512k Broadband",
      connectionTierId: "conn_dsl_512k",
      speedLabel: "512k DSL",
    },
  },
  {
    partId: "hw_net_dsl_1m",
    slotKind: "network",
    displayName: "AlderNet Turbo 1 Mbps Ethernet Card",
    shortSpec: "1 Mbps Cable/DSL (18x faster)",
    description: "Near-instant web pages and brisk multi-megabyte downloads right from Room 206.",
    retailPriceCents: 7800,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: false,
    network: {
      partId: "hw_net_dsl_1m",
      name: "AlderNet Turbo 1 Mbps",
      connectionTierId: "conn_dsl_1m",
      speedLabel: "1 Mbps Cable",
    },
  },
  {
    partId: "hw_mon_crt_14",
    slotKind: "monitor",
    displayName: '14" Curved Glass Beige CRT',
    shortSpec: "Curved CRT · Visible Scanlines",
    description: "Warm humming 14-inch fishbowl CRT that came with Room 206's desk setup.",
    retailPriceCents: 4000,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    monitor: {
      partId: "hw_mon_crt_14",
      name: '14" Curved Glass CRT',
      kind: "crt_curved_14",
      curvature: 0.85,
      scanlineIntensity: 0.6,
      bloomIntensity: 0.45,
      flicker: true,
    },
  },
  {
    partId: "hw_mon_crt_17",
    slotKind: "monitor",
    displayName: '17" Aperture-Grille Flat CRT',
    shortSpec: "Flat Glass CRT · Crisp Color",
    description: "Heavy studio-grade flat CRT beloved by photographers and late-night coders.",
    retailPriceCents: 8400,
    usedPriceCents: 5200,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    monitor: {
      partId: "hw_mon_crt_17",
      name: '17" Flat Trinitron CRT',
      kind: "crt_flat_17",
      curvature: 0.2,
      scanlineIntensity: 0.25,
      bloomIntensity: 0.25,
      flicker: false,
    },
  },
  {
    partId: "hw_mon_lcd_15",
    slotKind: "monitor",
    displayName: '15" Orion SlimLine LCD Panel',
    shortSpec: "Flat LCD · Zero Scanlines / Flicker",
    description: "Cutting-edge 2005 flat-panel LCD that clears half the motel desk.",
    retailPriceCents: 13500,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: false,
    monitor: {
      partId: "hw_mon_lcd_15",
      name: '15" Orion SlimLine LCD',
      kind: "lcd_early_15",
      curvature: 0,
      scanlineIntensity: 0,
      bloomIntensity: 0.08,
      flicker: false,
    },
  },
  {
    partId: "hw_disc_orion60",
    slotKind: "os_disc",
    displayName: "Orion OS 6.0 Retail Install CD",
    shortSpec: "OS Disc · Needs 512 MB RAM + 4 GB Free Disk",
    description: "Official holographic install disc for Orion OS 6.0. Insert in CD drive and run OS Setup to upgrade.",
    retailPriceCents: 5800,
    usedPriceCents: 3900,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: true,
    disc: {
      partId: "hw_disc_orion60",
      title: "Orion OS 6.0 Retail Install CD",
      discKind: "os_installer",
      osTarget: "orion60",
      description: "Upgrades Orion 4.8/5.0 to Orion 6.0 — unlocks Voyager 3, Pulse 6, and PhotoBox 3.0.",
    },
  },
  {
    partId: "hw_disc_orion70",
    slotKind: "os_disc",
    displayName: "Orion OS 7.0 Lumen Upgrade Disc",
    shortSpec: "OS Disc · Needs 1024 MB RAM + 8 GB Free Disk",
    description: "Early preview developer/retail disc for Orion OS 7.0 with translucent glass chrome.",
    retailPriceCents: 8800,
    inPhysicalShop: true,
    inTechMart: true,
    inBidBay: false,
    disc: {
      partId: "hw_disc_orion70",
      title: "Orion OS 7.0 Lumen Upgrade Disc",
      discKind: "os_installer",
      osTarget: "orion70",
      description: "Upgrades Orion 6.0 to Orion OS 7.0 with glass window compositing.",
    },
  },
  {
    partId: "hw_disc_luca_mix",
    slotKind: "media_disc",
    displayName: "Luca's Autumn Acoustic CD-R",
    shortSpec: "Audio CD-R · 4 Lo-Fi Tracks for RetroAmp",
    description: "Hand-labeled silver CD-R in Sharpie: 'Alderbrook Rainy Walk — Track 1-4'.",
    retailPriceCents: 0,
    inPhysicalShop: false,
    inTechMart: false,
    inBidBay: false,
    disc: {
      partId: "hw_disc_luca_mix",
      title: "Luca's Autumn Acoustic CD-R",
      discKind: "audio_cd",
      description: "Playable in RetroAmp once inserted into the CD-ROM drive.",
    },
  },
];

export function getHardwareCatalogPart(partId: string): HardwareCatalogPart | undefined {
  return HARDWARE_CATALOG.find((part) => part.partId === partId);
}

export function computeTotalRamMb(hardware: ModularPcHardware): number {
  return hardware.ramSticks.reduce((sum, stick) => sum + stick.sizeMb, 0);
}

export function createHomeStarterHardware(): ModularPcHardware {
  const mb = getHardwareCatalogPart("hw_mb_atx_478")!.motherboard!;
  const cpu = getHardwareCatalogPart("hw_cpu_celeron_24")!.cpu!;
  const ram = getHardwareCatalogPart("hw_ram_256")!.ram!;
  const storage = getHardwareCatalogPart("hw_hdd_20gb")!.storage!;
  const optical = getHardwareCatalogPart("hw_opt_cdrom_24x")!.optical!;
  const sound = getHardwareCatalogPart("hw_snd_sb16")!.sound!;
  const network = getHardwareCatalogPart("hw_net_modem_56k")!.network!;
  const monitor = getHardwareCatalogPart("hw_mon_crt_14")!.monitor!;

  return {
    motherboard: mb,
    cpu,
    ramSticks: [ram],
    storage,
    opticalDrive: optical,
    soundCard: sound,
    networkCard: network,
    monitor,
    insertedDisc: null,
  };
}

export function createLibraryTerminalHardware(): ModularPcHardware {
  return {
    motherboard: {
      partId: "hw_mb_campus_oem",
      name: "Campus Lab OEM Board",
      ramSlots: 2,
      maxRamMbPerSlot: 256,
      cpuSocket: "socket_478",
    },
    cpu: {
      partId: "hw_cpu_p3_12",
      name: "Pentium III 1.2 GHz",
      tier: 1,
      clockMhz: 1200,
      socket: "socket_478",
      cpuUnitsPerMinute: 70,
    },
    ramSticks: [
      {
        partId: "hw_ram_128",
        name: "128 MB SDRAM",
        sizeMb: 128,
        speedLabel: "PC133",
      },
    ],
    storage: {
      partId: "hw_hdd_8gb_campus",
      name: "8 GB Campus IDE Drive",
      capacityBytes: 8_000_000_000,
      rpm: 5400,
    },
    opticalDrive: {
      partId: "hw_opt_cdrom_24x",
      name: "24x IDE CD-ROM Drive",
      canWriteCd: false,
      speedLabel: "24x Read",
    },
    soundCard: {
      partId: "hw_snd_sb16",
      name: "Integrated AC97 Audio",
      richAudio: false,
    },
    networkCard: {
      partId: "hw_net_campus_t1",
      name: "Campus T1 Ethernet NIC",
      connectionTierId: "conn_school_lan",
      speedLabel: "Campus T1 LAN",
    },
    monitor: {
      partId: "hw_mon_crt_15_lab",
      name: '15" Library Lab CRT',
      kind: "crt_standard_15",
      curvature: 0.45,
      scanlineIntensity: 0.35,
      bloomIntensity: 0.25,
      flicker: false,
    },
    insertedDisc: null,
  };
}

export function createInternetCafeTerminalHardware(): ModularPcHardware {
  return {
    motherboard: {
      partId: "hw_mb_netpulse_pro",
      name: "NetPulse Booth ATX Board",
      ramSlots: 2,
      maxRamMbPerSlot: 512,
      cpuSocket: "socket_478",
    },
    cpu: {
      partId: "hw_cpu_p4_30",
      name: "Pentium 4 3.0 GHz",
      tier: 3,
      clockMhz: 3000,
      socket: "socket_478",
      cpuUnitsPerMinute: 180,
    },
    ramSticks: [
      {
        partId: "hw_ram_512",
        name: "512 MB DDR-400 RAM",
        sizeMb: 512,
        speedLabel: "DDR-400",
      },
    ],
    storage: {
      partId: "hw_hdd_40gb_cafe",
      name: "40 GB 7200 RPM Café Drive",
      capacityBytes: 40_000_000_000,
      rpm: 7200,
    },
    opticalDrive: {
      partId: "hw_opt_cdrw_52x",
      name: "52x CD-RW Drive",
      canWriteCd: true,
      speedLabel: "52x R/W",
    },
    soundCard: {
      partId: "hw_snd_audigy",
      name: "Sound Blaster Audigy SE",
      richAudio: true,
    },
    networkCard: {
      partId: "hw_net_dsl_512k",
      name: "NetPulse Broadband DSL 512k",
      connectionTierId: "conn_dsl_512k",
      speedLabel: "DSL 512k Broadband",
    },
    monitor: {
      partId: "hw_mon_crt_17",
      name: '17" Flat Trinitron CRT',
      kind: "crt_flat_17",
      curvature: 0.2,
      scanlineIntensity: 0.25,
      bloomIntensity: 0.25,
      flicker: false,
    },
    insertedDisc: null,
  };
}

export function installHardwarePartIntoPc(
  hardware: ModularPcHardware,
  partId: string,
  powerState: "on" | "off",
  replaceRamSlotIndex?: number,
): HardwareActionResult {
  const part = getHardwareCatalogPart(partId);
  if (!part) {
    return {
      ok: false,
      error: "part_not_found",
      reason: "Hardware component not found in catalog.",
    };
  }

  // Discs can be inserted while powered on
  if ((part.slotKind === "os_disc" || part.slotKind === "media_disc") && part.disc) {
    const previousDisc = hardware.insertedDisc?.partId ?? null;
    return {
      ok: true,
      hardware: {
        ...hardware,
        insertedDisc: part.disc,
      },
      returnedPartId: previousDisc,
      summary: `Inserted ${part.disc.title} into the ${hardware.opticalDrive.name}.`,
    };
  }

  // Internal/external physical component swap strictly requires PC powered off!
  if (powerState === "on") {
    return {
      ok: false,
      error: "pc_must_be_powered_off",
      reason: "Power off the Orion PC completely before opening the case or swapping hardware.",
    };
  }

  if (part.slotKind === "ram" && part.ram) {
    if (part.ram.sizeMb > hardware.motherboard.maxRamMbPerSlot) {
      return {
        ok: false,
        error: "ram_exceeds_motherboard_limit",
        reason: `${hardware.motherboard.name} supports up to ${hardware.motherboard.maxRamMbPerSlot} MB per RAM slot.`,
      };
    }

    if (
      replaceRamSlotIndex !== undefined &&
      replaceRamSlotIndex >= 0 &&
      replaceRamSlotIndex < hardware.ramSticks.length
    ) {
      const removed = hardware.ramSticks[replaceRamSlotIndex];
      const nextSticks = hardware.ramSticks.map((stick, idx) =>
        idx === replaceRamSlotIndex ? part.ram! : stick,
      );
      return {
        ok: true,
        hardware: { ...hardware, ramSticks: nextSticks },
        returnedPartId: removed.partId,
        summary: `Replaced RAM Slot #${replaceRamSlotIndex + 1} (${removed.name}) with ${part.ram.name}. Total RAM: ${nextSticks.reduce((s, x) => s + x.sizeMb, 0)} MB.`,
      };
    }

    if (hardware.ramSticks.length >= hardware.motherboard.ramSlots) {
      return {
        ok: false,
        error: "ram_slots_full",
        reason: `All ${hardware.motherboard.ramSlots} RAM slots are occupied. Choose a slot to replace or upgrade your motherboard.`,
      };
    }

    const nextSticks = [...hardware.ramSticks, part.ram];
    return {
      ok: true,
      hardware: { ...hardware, ramSticks: nextSticks },
      returnedPartId: null,
      summary: `Seated ${part.ram.name} into empty RAM Slot #${nextSticks.length}. Total RAM: ${nextSticks.reduce((s, x) => s + x.sizeMb, 0)} MB.`,
    };
  }

  if (part.slotKind === "cpu" && part.cpu) {
    if (part.cpu.socket !== hardware.motherboard.cpuSocket) {
      return {
        ok: false,
        error: "cpu_socket_mismatch",
        reason: `CPU requires ${part.cpu.socket}, but motherboard has ${hardware.motherboard.cpuSocket}.`,
      };
    }
    const prev = hardware.cpu.partId;
    return {
      ok: true,
      hardware: { ...hardware, cpu: part.cpu },
      returnedPartId: prev,
      summary: `Installed ${part.cpu.name} with fresh thermal paste.`,
    };
  }

  if (part.slotKind === "motherboard" && part.motherboard) {
    const prev = hardware.motherboard.partId;
    return {
      ok: true,
      hardware: { ...hardware, motherboard: part.motherboard },
      returnedPartId: prev,
      summary: `Mounted ${part.motherboard.name} (${part.motherboard.ramSlots} RAM slots).`,
    };
  }

  if (part.slotKind === "storage" && part.storage) {
    const prev = hardware.storage.partId;
    return {
      ok: true,
      hardware: { ...hardware, storage: part.storage },
      returnedPartId: prev,
      summary: `Cloned partition and installed ${part.storage.name}.`,
    };
  }

  if (part.slotKind === "network" && part.network) {
    const prev = hardware.networkCard.partId;
    return {
      ok: true,
      hardware: { ...hardware, networkCard: part.network },
      returnedPartId: prev,
      summary: `Seated ${part.network.name} into PCI slot (${part.network.speedLabel}).`,
    };
  }

  if (part.slotKind === "optical" && part.optical) {
    const prev = hardware.opticalDrive.partId;
    return {
      ok: true,
      hardware: { ...hardware, opticalDrive: part.optical },
      returnedPartId: prev,
      summary: `Mounted ${part.optical.name} into the 5.25-inch front bay.`,
    };
  }

  if (part.slotKind === "sound" && part.sound) {
    const prev = hardware.soundCard.partId;
    return {
      ok: true,
      hardware: { ...hardware, soundCard: part.sound },
      returnedPartId: prev,
      summary: `Installed ${part.sound.name} into PCI audio slot.`,
    };
  }

  if (part.slotKind === "monitor" && part.monitor) {
    const prev = hardware.monitor.partId;
    return {
      ok: true,
      hardware: { ...hardware, monitor: part.monitor },
      returnedPartId: prev,
      summary: `Connected ${part.monitor.name} to the VGA port.`,
    };
  }

  return {
    ok: false,
    error: "not_installable_part",
    reason: "This component cannot be installed in the PC tower.",
  };
}

export function ejectInsertedDiscFromPc(
  hardware: ModularPcHardware,
): { readonly hardware: ModularPcHardware; readonly ejectedPartId: string | null } {
  if (!hardware.insertedDisc) {
    return { hardware, ejectedPartId: null };
  }
  const ejectedPartId = hardware.insertedDisc.partId;
  return {
    hardware: { ...hardware, insertedDisc: null },
    ejectedPartId,
  };
}
