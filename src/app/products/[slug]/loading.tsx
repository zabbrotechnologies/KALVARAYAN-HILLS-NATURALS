export default function ProductDetailLoading() {
  return (
    <div
      className="page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'var(--_color---background-color--bg-color-beige-1, #f3f2ea)',
      }}
    >
      <div className="announcement-bar">
        <div className="announcement-bar-text">
          From the Hills, To Your Home — Natural food products by tribal women producers.
        </div>
      </div>

      <header
        className="navbar"
        style={{
          position: 'relative',
          padding: '1.5rem 5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ width: '160px', height: '32px', borderRadius: '999px', background: '#e8e6d8' }} />
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <div style={{ width: '96px', height: '40px', borderRadius: '999px', background: '#e8e6d8' }} />
          <div style={{ width: '88px', height: '40px', borderRadius: '999px', background: '#e8e6d8' }} />
        </div>
      </header>

      <main className="container-main" style={{ maxWidth: '76rem', margin: '1rem auto 6rem', padding: '0 1.5rem' }}>
        <div style={{ width: '220px', height: '16px', borderRadius: '6px', background: '#e8e6d8', marginBottom: '2rem' }} />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 'clamp(2rem, 5vw, 4rem)',
            alignItems: 'start',
          }}
        >
          <div
            style={{
              background: '#e8e6d8',
              borderRadius: '1.5rem',
              aspectRatio: '4 / 4.4',
            }}
          />
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <div style={{ width: '180px', height: '28px', borderRadius: '999px', background: '#e8e6d8' }} />
            <div style={{ width: '70%', height: '48px', borderRadius: '10px', background: '#e8e6d8' }} />
            <div style={{ width: '140px', height: '36px', borderRadius: '8px', background: '#e8e6d8' }} />
            <div style={{ width: '100%', height: '72px', borderRadius: '10px', background: '#e8e6d8' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
              <div style={{ height: '50px', borderRadius: '999px', background: '#e8e6d8' }} />
              <div style={{ height: '50px', borderRadius: '999px', background: '#d8d6c5' }} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
