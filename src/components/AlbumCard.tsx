import { Card } from "@/components/ui/card";

interface AlbumCardProps {
  title: string;
  image: string;
  photoCount: number;
  date: string;
}

const AlbumCard = ({ title, image, photoCount, date }: AlbumCardProps) => {
  return (
    <Card className="group overflow-hidden border-0 bg-card shadow-elegant hover:shadow-lg transition-all duration-smooth cursor-pointer">
      <div className="aspect-video overflow-hidden">
        <img 
          src={image} 
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-smooth"
        />
      </div>
      <div className="p-6">
        <h3 className="font-semibold text-lg text-foreground mb-2">{title}</h3>
        <div className="flex justify-between items-center text-sm text-muted-foreground">
          <span>{photoCount} photos</span>
          <span>{date}</span>
        </div>
      </div>
    </Card>
  );
};

export default AlbumCard;