import { Mail, MapPin, Camera } from "lucide-react";
import AlbumCard from "@/components/AlbumCard";
import photoshoot1 from "@/assets/photoshoot1.jpg";
import photoshoot2 from "@/assets/photoshoot2.jpg";
import photoshoot3 from "@/assets/photoshoot3.jpg";
import photoshoot4 from "@/assets/photoshoot4.jpg";
import photoshoot5 from "@/assets/photoshoot5.jpg";
import photoshoot6 from "@/assets/photoshoot6.jpg";

const Index = () => {
  const agentInfo = {
    name: "Priya Sharma",
    address: "Mumbai, Maharashtra, India",
    totalPhotoshoots: 127,
  };

  const albums = [
    {
      id: 1,
      title: "Fashion Studio Collection",
      image: photoshoot1,
      photoCount: 24,
      date: "Dec 2024",
    },
    {
      id: 2,
      title: "Natural Outdoor Series",
      image: photoshoot2,
      photoCount: 18,
      date: "Nov 2024",
    },
    {
      id: 3,
      title: "Artistic Portraits",
      image: photoshoot3,
      photoCount: 15,
      date: "Oct 2024",
    },
    {
      id: 4,
      title: "Urban Street Photography",
      image: photoshoot4,
      photoCount: 32,
      date: "Sep 2024",
    },
    {
      id: 5,
      title: "Professional Headshots",
      image: photoshoot5,
      photoCount: 20,
      date: "Aug 2024",
    },
    {
      id: 6,
      title: "Creative Concepts",
      image: photoshoot6,
      photoCount: 28,
      date: "Jul 2024",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-hero-gradient text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 tracking-tight">
            {agentInfo.name}
          </h1>
          <p className="text-xl md:text-2xl text-white/90 mb-8 font-light">
            Professional Photography Agent
          </p>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 text-lg">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-accent" />
              <span>{agentInfo.address}</span>
            </div>
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-accent" />
              <span>{agentInfo.totalPhotoshoots} Photoshoots Completed</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-accent" />
              <span>priya.sharma@example.com</span>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Portfolio Albums
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Explore our collection of professional photoshoots across various styles and concepts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {albums.map((album) => (
              <AlbumCard
                key={album.id}
                title={album.title}
                image={album.image}
                photoCount={album.photoCount}
                date={album.date}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-muted-foreground">
            © 2024 {agentInfo.name}. Professional Photography Services.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;