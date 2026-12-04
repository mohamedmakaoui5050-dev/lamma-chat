import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('LAMMA UI error:', error, info);
  }
  render() {
    if (this.state.error) {
      return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#09090b',color:'#f5f0e5',fontFamily:'system-ui',direction:'rtl',textAlign:'center'}}>
        <section style={{maxWidth:420,padding:24,border:'1px solid #80683b',borderRadius:18,background:'#171614'}}>
          <h2 style={{color:'#e3c982'}}>تعذر تشغيل لَمّة</h2>
          <p>حدث خطأ أثناء تشغيل الواجهة. أعد فتح التطبيق، وإذا تكرر الخطأ أرسل هذه الرسالة للدعم:</p>
          <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',fontSize:12,color:'#e3c982'}}>{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={()=>window.location.reload()} style={{padding:'11px 20px',border:0,borderRadius:10,background:'#d4b66d',fontWeight:700}}>إعادة المحاولة</button>
        </section>
      </main>;
    }
    return this.props.children;
  }
}

function Root() {
  React.useEffect(() => {
    document.getElementById('boot-fallback')?.remove();
  }, []);
  return <AppErrorBoundary><App /></AppErrorBoundary>;
}

window.addEventListener('error', (event) => {
  console.error('LAMMA window error:', event.error || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('LAMMA promise error:', event.reason);
});

createRoot(document.getElementById('root')).render(<Root />);
