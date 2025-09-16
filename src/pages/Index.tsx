import { Mail, MapPin, Camera } from "lucide-react";
import AlbumCard from "@/components/AlbumCard";
import PanoramaGallery from "@/components/PanoramaGallery";
import realestate1 from "@/assets/realestate1.jpg";
import realestate2 from "@/assets/realestate2.jpg";
import realestate3 from "@/assets/realestate3.jpg";
import realestate4 from "@/assets/realestate4.jpg";
import realestate5 from "@/assets/realestate5.jpg";
import realestate6 from "@/assets/realestate6.jpg";

const Index = () => {
  const agentInfo = {
    name: "Priya Sharma",
    address: "Mumbai, Maharashtra, India",
    totalPhotoshoots: 89,
  };

  const albums = [
    {
      id: 1,
      title: "Luxury Villa Collection",
      image: realestate1,
      photoCount: 35,
      date: "Dec 2024",
    },
    {
      id: 2,
      title: "Modern Apartment Interiors",
      image: realestate2,
      photoCount: 28,
      date: "Nov 2024",
    },
    {
      id: 3,
      title: "Commercial Properties",
      image: realestate3,
      photoCount: 42,
      date: "Oct 2024",
    },
    {
      id: 4,
      title: "Kitchen & Dining Spaces",
      image: realestate4,
      photoCount: 24,
      date: "Sep 2024",
    },
    {
      id: 5,
      title: "Master Bedroom Suites",
      image: realestate5,
      photoCount: 18,
      date: "Aug 2024",
    },
    {
      id: 6,
      title: "Outdoor & Pool Areas",
      image: realestate6,
      photoCount: 31,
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
            Real Estate Photography Specialist
          </p>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 text-lg">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-accent" />
              <span>{agentInfo.address}</span>
            </div>
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-accent" />
              <span>{agentInfo.totalPhotoshoots} Property Shoots Completed</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-accent" />
              <span>priya.sharma@example.com</span>
            </div>
          </div>
        </div>
      </section>

      {/* Panorama 3D Gallery */}
      <section className="py-10 md:py-12">
        <PanoramaGallery />
      </section>

      {/* Portfolio Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Real Estate Portfolio
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Professional real estate photography showcasing luxury properties, interiors, and architectural details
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
            © 2024 {agentInfo.name}. Real Estate Photography Services.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;