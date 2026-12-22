const { sql, isDatabaseConfigured } = require('./client');

async function seed() {
  if (!isDatabaseConfigured()) {
    console.error('ERROR: DATABASE_URL is not configured in .env. Copy .env.example to .env and add your Neon connection string.');
    process.exit(1);
  }

  const services = [
    {
      slug: 'bridal-beauty',
      title: 'Bridal Beauty',
      summary: 'Complete hair, makeup and skincare packages for your most important day.',
      image_url: '/images/img-15.jpeg',
      price_from_cents: 29000,
    },
    {
      slug: 'facial-rituals',
      title: 'Facial Rituals',
      summary: 'Restorative facials using premium products that renew your skin and calm your mind.',
      image_url: '/images/img-16.jpeg',
      price_from_cents: 12000,
    },
    {
      slug: 'hair-and-styling',
      title: 'Hair & Styling',
      summary: 'Precision cuts, balayage and styling tailored to your face shape, lifestyle and taste.',
      image_url: '/images/img-17.jpeg',
      price_from_cents: 9500,
    },
  ];

  for (const s of services) {
    await sql`
      INSERT INTO services (slug, title, summary, image_url, price_from_cents)
      VALUES (${s.slug}, ${s.title}, ${s.summary}, ${s.image_url}, ${s.price_from_cents})
      ON CONFLICT (slug) DO NOTHING
    `;
  }

  const stylists = [
    {
      slug: 'alicia-beaumont',
      name: 'Alicia Beaumont',
      role: 'Senior Colorist',
      bio: 'Specializing in dimensional balayage and luminous natural tones.',
      image_url: '/images/img-19.jpeg',
    },
    {
      slug: 'clara-fontaine',
      name: 'Clara Fontaine',
      role: 'Lead Aesthetician',
      bio: 'Focused on barrier-restoring facial rituals and holistic skincare.',
      image_url: '/images/img-20.jpeg',
    },
    {
      slug: 'leon-moreau',
      name: 'Leon Moreau',
      role: 'Creative Hair Director',
      bio: 'Precision cuts and editorial styling tailored to your features.',
      image_url: '/images/img-21.jpeg',
    },
  ];

  for (const st of stylists) {
    await sql`
      INSERT INTO stylists (slug, name, role, bio, image_url)
      VALUES (${st.slug}, ${st.name}, ${st.role}, ${st.bio}, ${st.image_url})
      ON CONFLICT (slug) DO NOTHING
    `;
  }

  const blogPosts = [
    {
      slug: '10-minute-morning-hair-routine',
      title: '10-Minute Morning Hair Routine',
      excerpt: 'Effortless daily habits to keep hair glossy, protected and frizz-free.',
      category: 'Hair Care',
      image_url: '/images/img-02.jpeg',
    },
    {
      slug: 'layering-skincare-the-right-way',
      title: 'Layering Skincare the Right Way',
      excerpt: 'The exact order to apply cleansers, serums and moisturizers for maximum glow.',
      category: 'Skincare',
      image_url: '/images/img-13.jpeg',
    },
    {
      slug: 'restorative-facials-for-stress-relief',
      title: 'Restorative Facials for Stress Relief',
      excerpt: 'How calm studio rituals lower tension and revive tired skin.',
      category: 'Wellness',
      image_url: '/images/img-16.jpeg',
    },
  ];

  for (const post of blogPosts) {
    await sql`
      INSERT INTO blog_posts (slug, title, excerpt, category, image_url)
      VALUES (${post.slug}, ${post.title}, ${post.excerpt}, ${post.category}, ${post.image_url})
      ON CONFLICT (slug) DO NOTHING
    `;
  }

  console.log('Neon database seeded successfully.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
