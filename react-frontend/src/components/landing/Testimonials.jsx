// components/Testimonials.js
import React from 'react';
import { motion } from 'framer-motion';
import { StarIcon } from "@heroicons/react/24/outline";

const Testimonials = ({ id = 'testimonials' }) => {
  const testimonials = [
    {
      name: "Juan Dela Cruz",
      program: "BS Information Technology • Class of 2018",
      testimonial: "The E-YearBook helped me reconnect with classmates and showcase my career path to younger batches.",
      avatar: "https://ui-avatars.com/api/?name=Juan+Dela+Cruz&background=0B6E4F&color=fff"
    },
    {
      name: "Maria Santos",
      program: "BSE English • Class of 2015",
      testimonial: "Uploading our batch photos and honors list was seamless. It's inspiring to see how far we've all come.",
      avatar: "https://ui-avatars.com/api/?name=Maria+Santos&background=0B6E4F&color=fff"
    },
    {
      name: "Ramon Reyes",
      program: "BS Agriculture • Class of 2010",
      testimonial: "A lasting digital legacy for MinSU. Future students can now explore real alumni journeys.",
      avatar: "https://ui-avatars.com/api/?name=Ramon+Reyes&background=0B6E4F&color=fff"
    }
  ];

  return (
    <section id={id} className="py-20 bg-gray-50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Alumni Voices</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">Real reflections from MinSU graduates about preserving their journey.</p>

          <div className="mt-8 text-lg font-semibold text-[var(--minsu-primary)]">MinSU Graduation Memories</div>
          <div className="mb-4 text-base text-gray-700">Snapshots of achievement and lifelong connections</div>

          {/* Still snapshots replacing previous video embeds */}
          <div className="flex justify-center mb-12">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-[var(--minsu-primary)] bg-black">
                    <img
                      src="https://tse3.mm.bing.net/th/id/OIP.6Ualn2uHAS8sp20Ep9kJWgHaFj?rs=1&pid=ImgDetMain&o=7&rm=3"
                      alt="MinSU alumni celebrating achievements"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      style={{ minHeight: 280 }}
                    />
                </div>
                <div className="w-full aspect-video rounded-2xl overflow-hidden shadow-lg border border-[var(--minsu-primary)] bg-black">
                    <img
                      src="https://scontent.fcrk3-1.fna.fbcdn.net/v/t39.30808-6/510762784_1150481383792849_1083660186727560186_n.jpg?_nc_cat=106&ccb=1-7&_nc_sid=f727a1&_nc_eui2=AeFsYE77ItAEw_PqGO-qLKR0GimNSktLFXIaKY1KS0sVcpXNn5qGIqFZ52njpdpLP7959Quf5MdcVPebvP8dak-o&_nc_ohc=MAK9lMd6AMEQ7kNvwEezraV&_nc_oc=AdlpA3Og4Skx7wKHeKZWz5WlqbTDTUtY4I19gWnTQMyZAFcZixNeqw1m6i100IhNFsg&_nc_zt=23&_nc_ht=scontent.fcrk3-1.fna&_nc_gid=r6yCW-H-bNoD04CDiQWhdA&oh=00_Afhhf0H98lwhcB7grbBTEkHEW31I2rGfmDikPl_LVaL-eA&oe=6928DB3D"
                      alt="Grad portrait from MinSU community"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      style={{ minHeight: 280 }}
                    />
                </div>
              </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.2 }}
              whileHover={{ y: -5 }}
              className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100"
            >
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={testimonial.avatar}
                  alt={testimonial.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <h4 className="font-semibold text-gray-900">{testimonial.name}</h4>
                  <p className="text-sm text-blue-600">{testimonial.program}</p>
                </div>
              </div>
              <p className="text-gray-600 italic">"{testimonial.testimonial}"</p>
              <div className="flex gap-1 mt-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon key={star} className="h-4 w-4 text-yellow-400 fill-current" />
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;