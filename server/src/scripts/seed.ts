import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User, type IUser } from '../models/User.js';
import { HelpRequest } from '../models/HelpRequest.js';
import { Resource } from '../models/Resource.js';
import { CommunityEvent } from '../models/CommunityEvent.js';
import { Notification } from '../models/Notification.js';

async function seedDemoData() {
  if (env.nodeEnv === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error('Refusing to seed demo data in production without ALLOW_DEMO_SEED=true.');
    process.exit(1);
  }

  await connectDatabase(env.mongodbUri);
  console.log('Connected to MongoDB for optional local demo seeding...');

  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  const demoAccounts = [
    {
      name: '[DEMO] Aarav Citizen',
      email: 'citizen.demo@goodneighbour.local',
      role: 'Citizen' as const,
      bio: 'Parent in Oakridge looking for after-school math support and sharing children books.',
      skills: ['Cooking', 'Community Organizing'],
      languages: ['English', 'Hindi'],
      coordinates: [72.8777, 19.076] as [number, number],
      areaName: 'Oakridge Central',
      days: ['Saturday', 'Sunday'],
      timeSlots: ['Afternoon'],
      categories: ['Community Support'],
    },
    {
      name: '[DEMO] Priya Volunteer',
      email: 'priya.demo@goodneighbour.local',
      role: 'Volunteer' as const,
      bio: 'Retired high school mathematics teacher happy to tutor Grade 6-10 students.',
      skills: ['Mathematics', 'Algebra', 'Tutoring'],
      languages: ['English', 'Hindi', 'Malayalam'],
      coordinates: [72.8802, 19.0785] as [number, number],
      areaName: 'Oakridge East',
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      timeSlots: ['Afternoon', 'Evening'],
      categories: ['Education and Tutoring'],
    },
    {
      name: '[DEMO] Daniel Volunteer',
      email: 'daniel.demo@goodneighbour.local',
      role: 'Volunteer' as const,
      bio: 'Civil engineer lending DIY tools and helping neighbours with household repairs.',
      skills: ['Household Repair', 'Handyman', 'Geometry'],
      languages: ['English'],
      coordinates: [72.8755, 19.0748] as [number, number],
      areaName: 'Oakridge West',
      days: ['Saturday', 'Sunday'],
      timeSlots: ['Morning', 'Afternoon'],
      categories: ['Household Support', 'Grocery and Essentials'],
    },
    {
      name: '[DEMO] Meera Moderator',
      email: 'admin.demo@goodneighbour.local',
      role: 'Admin/Moderator' as const,
      bio: 'Neighbourhood community organizer and safety moderator.',
      skills: ['Event Coordination', 'Community Support'],
      languages: ['English', 'Marathi', 'Hindi'],
      coordinates: [72.879, 19.077] as [number, number],
      areaName: 'Oakridge Parkside',
      days: ['Saturday', 'Sunday'],
      timeSlots: ['Morning'],
      categories: ['Community Support'],
    },
  ];

  const userMap = new Map<string, IUser>();

  for (const acct of demoAccounts) {
    let existing = await User.findOne({ email: acct.email });
    if (!existing) {
      existing = await User.create({
        name: acct.name,
        email: acct.email,
        passwordHash,
        role: acct.role,
        bio: acct.bio,
        skills: acct.skills,
        languages: acct.languages,
        serviceRadiusKm: 8,
        location: {
          type: 'Point',
          coordinates: acct.coordinates,
          areaName: acct.areaName,
        },
        availability: {
          days: acct.days,
          timeSlots: acct.timeSlots,
          categories: acct.categories,
          discoveryEnabled: true,
        },
      });
    }
    userMap.set(acct.email, existing);
  }

  const citizen = userMap.get('citizen.demo@goodneighbour.local')!;
  const priya = userMap.get('priya.demo@goodneighbour.local')!;
  const daniel = userMap.get('daniel.demo@goodneighbour.local')!;
  const admin = userMap.get('admin.demo@goodneighbour.local')!;

  const existingReqCount = await HelpRequest.countDocuments({ createdBy: citizen._id });
  if (existingReqCount === 0) {
    const reqDoc = await HelpRequest.create({
      title: '[DEMO] Grade 7 Algebra & Fractions Help',
      description: 'Looking for a patient neighbour to help my child practice algebra word problems twice a week.',
      category: 'Education and Tutoring',
      urgency: 'medium',
      preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      preferredTime: 'Afternoon 4:00 PM',
      location: { type: 'Point', coordinates: citizen.location.coordinates, areaName: 'Oakridge Central' },
      serviceRadiusKm: 5,
      requiredSkills: ['Mathematics', 'Algebra'],
      preferredLanguages: ['English', 'Hindi'],
      status: 'Open',
      createdBy: citizen._id,
    });

    await Notification.create({
      userId: priya._id,
      type: 'volunteer_invitation',
      title: '[DEMO] Nearby math tutoring request',
      body: `A neighbour in Oakridge posted: "${reqDoc.title}".`,
      link: `/app/requests?id=${reqDoc._id.toString()}`,
      relatedId: reqDoc._id,
    });
  }

  const existingResCount = await Resource.countDocuments({ owner: daniel._id });
  if (existingResCount === 0) {
    await Resource.create([
      {
        title: '[DEMO] Cordless Drill & Bit Set',
        description: '18V drill with masonry and wood bits available for weekend home projects.',
        category: 'Tools',
        exchangeType: 'lend',
        condition: 'good',
        availability: 'Weekends',
        location: { type: 'Point', coordinates: daniel.location.coordinates, areaName: 'Oakridge West' },
        owner: daniel._id,
        status: 'Available',
      },
      {
        title: '[DEMO] Grade 7 Science & Math Reference Books',
        description: 'Clean gently used reference workbooks ready to donate to a local student.',
        category: 'Books',
        exchangeType: 'donate',
        condition: 'like_new',
        availability: 'Evenings',
        location: { type: 'Point', coordinates: priya.location.coordinates, areaName: 'Oakridge East' },
        owner: priya._id,
        status: 'Available',
      },
    ]);
  }

  const existingEventCount = await CommunityEvent.countDocuments({ organizer: admin._id });
  if (existingEventCount === 0) {
    await CommunityEvent.create({
      title: '[DEMO] Saturday Morning Pocket Park Cleanup',
      description: 'Bring reusable gloves if you have them—bags and refreshments provided for all volunteers.',
      category: 'Neighborhood Cleanup',
      organizer: admin._id,
      location: { type: 'Point', coordinates: admin.location.coordinates, areaName: 'Oakridge Pocket Park' },
      date: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
      startTime: '09:00',
      endTime: '11:30',
      capacity: 30,
      requiredSkills: ['Gardening', 'Community Support'],
      participants: [priya._id],
      status: 'Upcoming',
    });
  }

  console.log('Demo seed complete. Demo login password for all [DEMO] accounts: DemoPass123!');
  await disconnectDatabase();
}

seedDemoData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
